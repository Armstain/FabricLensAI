import { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, Animated, Easing, LayoutAnimation, Platform, UIManager } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions } from "expo-camera";
import { colors, fonts, CLASS_COLORS } from "../theme";
import { detectImage } from "../api/detect";
import { severityPointsForDetection } from "../grading";
import { saveSession, generateSessionId } from "../storage/sessions";
import BoundingBoxOverlay from "../components/BoundingBoxOverlay";
import BackendStatusBadge from "../components/BackendStatusBadge";
import { CAPTURE_GAP_MS } from "../config";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const BOX_TRANSITION = {
  duration: 400,
  update: { type: LayoutAnimation.Types.easeInEaseOut },
};

export default function LiveScanScreen({ route, navigation }) {
  const { rollId, fabricType, lengthM, widthM, lineSpeedMPerMin } = route.params;
  const [permission, requestPermission] = useCameraPermissions();

  const cameraRef = useRef(null);
  const capturingRef = useRef(false);
  const isActiveRef = useRef(true);
  const loopStartedRef = useRef(false);
  const startTimeRef = useRef(Date.now());
  const elapsedMsRef = useRef(0);
  const allDetectionsRef = useRef([]);

  const [previewLayout, setPreviewLayout] = useState({ width: 0, height: 0 });
  const [liveDetections, setLiveDetections] = useState([]);
  const [liveImageDims, setLiveImageDims] = useState({ width: 0, height: 0 });
  const [defectCount, setDefectCount] = useState(0);
  const [toast, setToast] = useState(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [debugStats, setDebugStats] = useState({ attempts: 0, notReady: 0, sent: 0, ok: 0, errors: 0, lastError: "" });

  const scanLineAnim = useRef(new Animated.Value(0)).current;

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

  // Continuous scan: as soon as one capture+detect round trip finishes, fire the
  // next one immediately (see captureAndDetect's finally block) instead of waiting
  // on a fixed interval. Cadence is bounded only by actual round-trip time.
  //
  // Only kick off the self-rescheduling chain once the camera permission is granted
  // AND the native camera session has actually reported ready via onCameraReady —
  // the ref existing is not enough; calling takePictureAsync before the native
  // session is truly ready can hang its promise forever instead of erroring.
  useEffect(() => {
    isActiveRef.current = true;
    if (permission?.granted && cameraReady && !loopStartedRef.current) {
      loopStartedRef.current = true;
      captureAndDetect();
    }
    return () => {
      isActiveRef.current = false;
    };
  }, [permission?.granted, cameraReady]);

  function currentProgressM(elapsed) {
    const elapsedMin = elapsed / 60000;
    return Math.min(lengthM, elapsedMin * lineSpeedMPerMin);
  }

  function withTimeout(promise, ms, label) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)),
    ]);
  }

  async function captureAndDetect() {
    setDebugStats((s) => ({ ...s, attempts: s.attempts + 1 }));
    if (capturingRef.current) return;
    if (!cameraRef.current || !cameraReady) {
      setDebugStats((s) => ({ ...s, notReady: s.notReady + 1 }));
      // Camera not mounted/ready yet — retry shortly instead of dying permanently.
      if (isActiveRef.current) setTimeout(captureAndDetect, CAPTURE_GAP_MS);
      return;
    }
    capturingRef.current = true;
    try {
      const photo = await withTimeout(
        cameraRef.current.takePictureAsync({ quality: 0.5, skipProcessing: true }),
        8000,
        "takePictureAsync"
      );
      setDebugStats((s) => ({ ...s, sent: s.sent + 1 }));
      const result = await detectImage(photo.uri);
      setDebugStats((s) => ({ ...s, ok: s.ok + 1 }));
      LayoutAnimation.configureNext(BOX_TRANSITION);
      setLiveImageDims({ width: result.image_width, height: result.image_height });
      setLiveDetections(result.detections);

      if (result.detections.length) {
        const progressM = currentProgressM(elapsedMsRef.current);
        const withMeta = result.detections.map((d) => ({
          ...d,
          points: severityPointsForDetection(d, result.image_width, result.image_height),
          atProgressM: progressM,
          frameWidth: result.image_width,
          frameHeight: result.image_height,
        }));
        allDetectionsRef.current = [...allDetectionsRef.current, ...withMeta];
        setDefectCount(allDetectionsRef.current.length);
        setToast(withMeta[0]);
        setTimeout(() => setToast(null), 3200);
      }
    } catch (err) {
      const message = String(err?.message || err);
      console.warn("detect request failed:", message);
      setDebugStats((s) => ({ ...s, errors: s.errors + 1, lastError: message }));
    } finally {
      capturingRef.current = false;
      if (isActiveRef.current) {
        setTimeout(captureAndDetect, CAPTURE_GAP_MS);
      }
    }
  }

  async function stopScan() {
    isActiveRef.current = false;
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

  if (!permission) {
    return <View style={styles.container} />;
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Text style={styles.permissionText}>Camera access is needed to scan fabric for defects.</Text>
        <Pressable style={styles.grantButton} onPress={requestPermission}>
          <Text style={styles.grantButtonText}>Grant permission</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const progressM = currentProgressM(elapsedMs);
  const progressPct = lengthM > 0 ? Math.min(100, (progressM / lengthM) * 100) : 0;

  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [previewLayout.height * 0.06, previewLayout.height * 0.94],
  });

  return (
    <View style={styles.container}>
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e) => setPreviewLayout({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          onCameraReady={() => setCameraReady(true)}
        />

        <BoundingBoxOverlay
          detections={liveDetections}
          imageWidth={liveImageDims.width}
          imageHeight={liveImageDims.height}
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
              <BackendStatusBadge />
            </View>
            <Pressable style={styles.cancelChip} onPress={() => navigation.goBack()}>
              <Text style={styles.cancelChipText}>CANCEL</Text>
            </Pressable>
          </View>

          <View style={styles.debugBox}>
            <Text style={styles.debugText}>
              attempts:{debugStats.attempts} notReady:{debugStats.notReady} sent:{debugStats.sent} ok:{debugStats.ok}{" "}
              errors:{debugStats.errors}
            </Text>
            {!!debugStats.lastError && <Text style={styles.debugText}>lastError: {debugStats.lastError}</Text>}
          </View>

          {toast && (
            <View style={styles.toast}>
              <View style={[styles.toastDot, { backgroundColor: CLASS_COLORS[toast.class] || colors.accent }]} />
              <View>
                <Text style={styles.toastTitle}>Snapshot logged</Text>
                <Text style={styles.toastMeta}>
                  {toast.class} · {toast.atProgressM.toFixed(1)} m · #{String(defectCount).padStart(2, "0")}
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
  debugBox: {
    marginHorizontal: 14,
    marginTop: 8,
    padding: 8,
    borderRadius: 8,
    backgroundColor: "rgba(10,11,13,0.72)",
    borderWidth: 1,
    borderColor: colors.border,
  },
  debugText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.textMono,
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
