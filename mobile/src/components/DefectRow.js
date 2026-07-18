import { View, Text, StyleSheet } from "react-native";
import { colors, fonts, CLASS_COLORS } from "../theme";
import { severityLabel } from "../grading";

export default function DefectRow({ detection, meta }) {
  const color = CLASS_COLORS[detection.class] || colors.accent;
  const severity = severityLabel(detection.points);

  return (
    <View style={styles.row}>
      <View style={[styles.swatch, { borderColor: color }]}>
        <View style={[styles.swatchInner, { borderColor: color }]} />
      </View>
      <View style={styles.info}>
        <Text style={styles.className}>{detection.class}</Text>
        <Text style={styles.meta}>{meta}</Text>
      </View>
      <View style={styles.trailing}>
        <Text style={[styles.severity, { backgroundColor: color }]}>{severity}</Text>
        <Text style={styles.confidence}>{detection.confidence.toFixed(2)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  swatch: {
    width: 46,
    height: 46,
    borderRadius: 9,
    backgroundColor: "#bcae90",
    alignItems: "center",
    justifyContent: "center",
  },
  swatchInner: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    borderRadius: 2,
  },
  info: {
    flex: 1,
  },
  className: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  meta: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  trailing: {
    alignItems: "flex-end",
  },
  severity: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 10,
    color: colors.bg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: "hidden",
  },
  confidence: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textMono,
    marginTop: 5,
  },
});
