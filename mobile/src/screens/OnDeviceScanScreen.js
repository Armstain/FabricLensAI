import { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Animated, Easing } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Camera, useCameraDevice, useCameraPermission, useFrameProcessor, runAtTargetFps } from "react-native-vision-camera";
import { useTensorflowModel } from "react-native-fast-tflite";
import { useResizePlugin } from "vision-camera-resize-plugin";
import { Worklets } from "react-native-worklets-core";

import { colors, fonts, CLASS_COLORS } from "../theme";
import { severityPointsForDetection } from "../grading";
import { saveSession, generateSessionId } from "../storage/sessions";
import BoundingBoxOverlay from "../components/BoundingBoxOverlay";
import { API_BASE_URL } from "../config";
import { parseYoloOutput, CLASS_NAMES } from "../ondevice/postprocess";

const MODEL_INPUT_SIZE = 320;
const CONF_THRESHOLD = 0.35;
const IOU_THRESHOLD = 0.45;
const MAX_DETECTIONS = 20;
const INFERENCE_FPS = 4;
const SESSION_LOG_INTERVAL_MS = 2500;

export default function OnDeviceScanScreen({ route, navigation }) {
  const { rollId, fabricType, lengthM, widthM, lineSpeedMPerMin } = route.params;
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice("back");

  // Model is downloaded from the backend at runtime (not bundled in the APK)
  // so model updates never require an app rebuild.
  const tflite = useTensorflowModel({ url: `${API_BASE_URL}/model.tflite` });
  const model = tflite.state === "loaded" ? tflite.model : undefined;

  const startTimeRef = useRef(Date.now());
  const elapsedMsRef = useRef(0);
  const allDetectionsRef = useRef([]);
  const lastLogTimeRef = useRef(0);
  const lastInferTimeRef = useRef(0);

  const [previewLayout, setPreviewLayout] = useState({ width: 0, height: 0 });
  const [liveDetections, setLiveDetections] = useState([]);
  const [defectCount, setDefectCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [fps, setFps] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const scanLineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!hasPermission) requestPermission();
  }, [hasPermission]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(scanLineAnim, { toValue: 0, duration: 1700, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  useEffect(() => {
    const tick = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current;
      elapsedMsRef.current = elapsed;
      setElapsedMs(elapsed);
    }, 300);
    return () => clearInterval(tick);
  }, []);

  function currentProgressM(elapsed) {
    const elapsedMin = elapsed / 60000;
    return Math.min(lengthM, elapsedMin * lineSpeedMPerMin);
  }

  // Receives worklet results on the JS thread. Boxes are normalized 0..1, so the
  // overlay is driven with imageWidth/Height = 1 and grading sees box area as a
  // fraction of the frame directly.
  const onDetections = useMemo(
    () =>
      Worklets.createRunOnJS((raw) => {
        const now = Date.now();
        if (lastInferTimeRef.current) {
          setFps(Math.round((1000 / (now - lastInferTimeRef.current)) * 10) / 10);
        }
        lastInferTimeRef.current = now;

        const detections = raw.map((d) => ({
          class: CLASS_NAMES[d.classIndex] || `class_${d.classIndex}`,
          confidence: d.confidence,
          bbox: { x1: d.x1, y1: d.y1, x2: d.x2, y2: d.y2 },
        }));
        setLiveDetections(detections);

        // Live boxes update every inference, but the session log samples at a
        // slower cadence so a defect sitting in view for 10s isn't logged 40x.
        if (detections.length && now - lastLogTimeRef.current >= SESSION_LOG_INTERVAL_MS) {
          lastLogTimeRef.current = now;
          const progressM = currentProgressM(elapsedMsRef.current);
          const withMeta = detections.map((d) => ({
            ...d,
            points: severityPointsForDetection(d, 1, 1),
            atProgressM: progressM,
            frameWidth: 1,
            frameHeight: 1,
          }));
          allDetectionsRef.current = [...allDetectionsRef.current, ...withMeta];
          setDefectCount(allDetectionsRef.current.length);
          setToast(withMeta[0]);
          setTimeout(() => setToast(null), 3200);
        }
      }),
    []
  );

  const { resize } = useResizePlugin();

  const frameProcessor = useFrameProcessor(
    (frame) => {
      "worklet";
      if (model == null) return;
      runAtTargetFps(INFERENCE_FPS, () => {
        "worklet";
        // Rotate the sensor-oriented frame upright before feeding the model.
        const rotation =
          frame.orientation === "landscape-right"
            ? "90deg"
            : frame.orientation === "landscape-left"
              ? "270deg"
              : frame.orientation === "portrait-upside-down"
                ? "180deg"
                : "0deg";

        const resized = resize(frame, {
          scale: { width: MODEL_INPUT_SIZE, height: MODEL_INPUT_SIZE },
          pixelFormat: "rgb",
          dataType: "float32",
          rotation,
        });

        const outputs = model.runSync([resized]);
        const detections = parseYoloOutput(outputs[0], CLASS_NAMES.length, CONF_THRESHOLD, IOU_THRESHOLD, MAX_DETECTIONS);
        onDetections(detections);
      });
    },
    [model, onDetections]
  );

  async function stopScan() {
    setIsActive(false);
    const session = {
      id: generateSessionId(),
      rollId,
      fabricType,
      roll: { lengthM, widthM },
      lineSpeedMPerMin,
      startedAt: startTimeRef.current,
      finishedAt: Date.now(),
      elapsedMs: Date.now() - startTimeRef.current,
      detections: allDetectionsRef.current,
    };
    await saveSession(session);
    navigation.replace("Results", { sessionId: session.id });
  }

  if (!hasPermission) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Text style={styles.permissionText}>Camera access is needed to scan fabric for defects.</Text>
        <Pressable style={styles.grantButton} onPress={requestPermission}>
          <Text style={styles.grantButtonText}>Grant permission</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  if (device == null) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Text style={styles.permissionText}>No back camera found on this device.</Text>
      </SafeAreaView>
    );
  }

  const progressM = currentProgressM(elapsedMs);
  const progressPct = lengthM > 0 ? Math.min(100, (progressM / lengthM) * 100) : 0;

  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [previewLayout.height * 0.06, previewLayout.height * 0.94],
  });

  const modelStatusLabel =
    tflite.state === "loaded" ? `ON-DEVICE · ${fps} fps` : tflite.state === "error" ? "MODEL DOWNLOAD FAILED" : "DOWNLOADING MODEL…";
  const modelStatusColor = tflite.state === "loaded" ? colors.success : tflite.state === "error" ? colors.danger : colors.textSecondary;

  return (
    <View style={styles.container}>
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e) => setPreviewLayout({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        <Camera style={StyleSheet.absoluteFill} device={device} isActive={isActive} frameProcessor={frameProcessor} />

        <BoundingBoxOverlay
          detections={liveDetections}
          imageWidth={1}
          imageHeight={1}
          displayWidth={previewLayout.width}
          displayHeight={previewLayout.height}
        />

        <Animated.View
          style={[styles.scanLine, { width: previewLayout.width - 40, transform: [{ translateY: scanLineTranslateY }] }]}
        />

        <SafeAreaView style={styles.overlaySafeArea} pointerEvents="box-none">
          <View style={styles.topBar}>
            <View style={{ gap: 8 }}>
              <View style={styles.rollChip}>
                <Text style={styles.rollChipTitle}>{rollId}</Text>
                <Text style={styles.rollChipSubtitle}>
                  {fabricType} · {widthM.toFixed(1)} m width
                </Text>
              </View>
              <View style={styles.modelChip}>
                <View style={[styles.modelDot, { backgroundColor: modelStatusColor }]} />
                <Text style={[styles.modelChipText, { color: modelStatusColor }]}>{modelStatusLabel}</Text>
              </View>
            </View>
            <Pressable style={styles.cancelChip} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelChipText}>CANCEL</Text>
            </Pressable>
          </View>

          {toast && (
            <View style={styles.toast}>
              <View style={[styles.toastDot, { backgroundColor: CLASS_COLORS[toast.class] || colors.accent }]} />
              <View>
                <Text style={styles.toastTitle}>Snapshot logged</Text>
                <Text style={styles.toastMeta}>
                  {toast.class} · {toast.atProgressM.toFixed(1)} m · #{String(allDetectionsRef.current.length).padStart(2, "0")}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.bottomArea}>
            <View style={styles.progressRow}>
              <Text style={styles.progressText}>
                {progressM.toFixed(1)} m <Text style={styles.progressTotal}>/ {lengthM.toFixed(1)} m</Text>
              </Text>
              <View style={styles.defectPill}>
                <View style={styles.defectDot} />
                <Text style={styles.defectPillText}>{defectCount} defects</Text>
              </View>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
            </View>

            <View style={styles.controlBar}>
              <View style={{ width: 44 }} />
              <Pressable style={styles.stopButton} onPress={stopScan}>
                <View style={styles.stopIcon} />
              </Pressable>
              <View style={styles.countBadgeWrap}>
                <Text style={styles.countBadgeText}>{defectCount}</Text>
              </View>
            </View>
            <Text style={styles.stopLabel}>STOP &amp; VIEW RESULTS</Text>
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 20,
  },
  permissionText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: "center",
  },
  grantButton: {
    backgroundColor: colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  grantButtonText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.bg,
  },
  scanLine: {
    position: "absolute",
    left: 20,
    height: 2,
    backgroundColor: colors.accent,
    shadowColor: colors.accent,
    shadowOpacity: 0.6,
    shadowRadius: 8,
  },
  overlaySafeArea: {
    flex: 1,
    justifyContent: "space-between",
  },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  rollChip: {
    backgroundColor: "rgba(10,11,13,0.72)",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  rollChipTitle: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
  rollChipSubtitle: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  modelChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: "rgba(10,11,13,0.72)",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  modelDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  modelChipText: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 10,
    letterSpacing: 1,
  },
  cancelChip: {
    backgroundColor: "rgba(10,11,13,0.72)",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  cancelChipText: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 11,
    color: colors.textSecondary,
    letterSpacing: 1,
  },
  toast: {
    position: "absolute",
    top: 74,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "rgba(15,17,20,0.94)",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 10,
  },
  toastDot: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  toastTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    color: colors.textPrimary,
  },
  toastMeta: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bottomArea: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    gap: 10,
    backgroundColor: "rgba(8,9,11,0.85)",
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressText: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.textPrimary,
  },
  progressTotal: {
    color: colors.textSecondary,
  },
  defectPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,69,58,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,69,58,0.5)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  defectDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.danger,
  },
  defectPillText: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 11,
    color: colors.danger,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.14)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: colors.accent,
    borderRadius: 3,
  },
  controlBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
  },
  stopButton: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 3,
    borderColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  stopIcon: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: colors.danger,
  },
  countBadgeWrap: {
    width: 44,
    height: 44,
    borderRadius: 11,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  countBadgeText: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  stopLabel: {
    alignSelf: "center",
    fontFamily: fonts.mono,
    fontSize: 9,
    letterSpacing: 2,
    color: colors.accent,
  },
});
