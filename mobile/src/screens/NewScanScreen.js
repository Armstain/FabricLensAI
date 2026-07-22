import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts } from "../theme";
import { listSessions, generateRollId } from "../storage/sessions";
import BackendStatusBadge from "../components/BackendStatusBadge";
import { onDeviceScanAvailable } from "../ondevice/available";

const FIELDS = [
  { key: "rollId", label: "ROLL ID", keyboardType: "default" },
  { key: "fabricType", label: "FABRIC TYPE", keyboardType: "default" },
  { key: "lengthM", label: "ROLL LENGTH (M)", keyboardType: "numeric" },
  { key: "widthM", label: "ROLL WIDTH (M)", keyboardType: "numeric" },
  { key: "lineSpeedMPerMin", label: "LINE SPEED (M/MIN)", keyboardType: "numeric" },
];

export default function NewScanScreen({ navigation }) {
  const [values, setValues] = useState({
    rollId: "R-2418",
    fabricType: "Cotton Twill",
    lengthM: "18",
    widthM: "1.6",
    lineSpeedMPerMin: "6",
  });

  useEffect(() => {
    listSessions().then((sessions) => {
      setValues((v) => ({ ...v, rollId: generateRollId(sessions.length) }));
    });
  }, []);

  function update(key, text) {
    setValues((v) => ({ ...v, [key]: text }));
  }

  function startScan() {
    // Prefer on-device inference when the native build supports it (EAS dev
    // client / production APK); Expo Go falls back to server-side detection.
    navigation.navigate(onDeviceScanAvailable ? "OnDeviceScan" : "LiveScan", {
      rollId: values.rollId.trim() || "R-0000",
      fabricType: values.fabricType.trim() || "Unknown fabric",
      lengthM: parseFloat(values.lengthM) || 1,
      widthM: parseFloat(values.widthM) || 1,
      lineSpeedMPerMin: parseFloat(values.lineSpeedMPerMin) || 1,
    });
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>New Scan</Text>
          <Text style={styles.subtitle}>Set up the roll before starting live inspection.</Text>
          <View style={{ marginBottom: 16 }}>
            {onDeviceScanAvailable ? (
              <View style={styles.onDeviceBadge}>
                <View style={styles.onDeviceDot} />
                <Text style={styles.onDeviceBadgeText}>ON-DEVICE MODEL · NO BACKEND NEEDED</Text>
              </View>
            ) : (
              <BackendStatusBadge />
            )}
          </View>

          {FIELDS.map((field) => (
            <View key={field.key} style={styles.field}>
              <Text style={styles.label}>{field.label}</Text>
              <TextInput
                style={styles.input}
                value={values[field.key]}
                onChangeText={(text) => update(field.key, text)}
                keyboardType={field.keyboardType}
                placeholderTextColor={colors.textMuted}
              />
            </View>
          ))}

          <Pressable style={({ pressed }) => [styles.startButton, pressed && { transform: [{ scale: 0.98 }], opacity: 0.9 }]} onPress={startScan}>
            <Text style={styles.startButtonText}>Start Scan</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  onDeviceBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  onDeviceDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  onDeviceBadgeText: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.success,
  },
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 20,
    gap: 4,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 28,
    color: colors.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontFamily: fonts.mono,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.textSecondary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
  startButton: {
    marginTop: 12,
    height: 54,
    borderRadius: 14,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  startButtonText: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.bg,
  },
});
