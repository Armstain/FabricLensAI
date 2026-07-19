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

        // Labels are wider than most narrow boxes, so anchor position based on
        // how close the box is to the screen edges instead of always pinning
        // above-left — otherwise the text runs off-screen or under the top UI.
        const nearTopEdge = top < 26;
        const nearRightEdge = left + width > displayWidth - 110;

        const labelPositionStyle = nearTopEdge
          ? { top: 4 }
          : { top: -24 };
        Object.assign(labelPositionStyle, nearRightEdge ? { right: -2 } : { left: -2 });

        return (
          <View key={index} style={[styles.box, { left, top, width, height, borderColor: color }]}>
            <Text style={[styles.label, labelPositionStyle, { backgroundColor: color }]}>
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
    color: colors.bg,
    fontFamily: fonts.monoSemiBold,
    fontSize: 12,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 4,
    overflow: "hidden",
    textShadowColor: "rgba(0,0,0,0.25)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
});
