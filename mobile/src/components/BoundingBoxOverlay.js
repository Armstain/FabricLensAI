import { View, Text, StyleSheet } from "react-native";
import { colors, fonts, CLASS_COLORS } from "../theme";

export default function BoundingBoxOverlay({ detections, imageWidth, imageHeight, displayWidth, displayHeight }) {
  if (!detections?.length || !imageWidth || !imageHeight) return null;

  const scaleX = displayWidth / imageWidth;
  const scaleY = displayHeight / imageHeight;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {detections.map((detection, index) => {
        const { x1, y1, x2, y2 } = detection.bbox;
        const color = CLASS_COLORS[detection.class] || colors.accent;
        const left = x1 * scaleX;
        const top = y1 * scaleY;
        const width = Math.max(0, (x2 - x1) * scaleX);
        const height = Math.max(0, (y2 - y1) * scaleY);

        return (
          <View key={index} style={[styles.box, { left, top, width, height, borderColor: color }]}>
            <Text style={[styles.label, { backgroundColor: color }]}>
              {detection.class.toUpperCase()} · {detection.confidence.toFixed(2)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: "absolute",
    borderWidth: 2,
    borderRadius: 3,
  },
  label: {
    position: "absolute",
    top: -21,
    left: -2,
    color: colors.bg,
    fontFamily: fonts.monoSemiBold,
    fontSize: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 3,
    overflow: "hidden",
  },
});
