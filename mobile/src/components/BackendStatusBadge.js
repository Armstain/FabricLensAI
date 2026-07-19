import { View, Text, StyleSheet } from "react-native";
import { colors, fonts } from "../theme";
import useBackendStatus from "../hooks/useBackendStatus";

const CONFIG = {
  checking: { color: colors.textSecondary, label: "CHECKING…" },
  online: { color: colors.success, label: "MODEL ONLINE" },
  offline: { color: colors.danger, label: "MODEL OFFLINE" },
};

export default function BackendStatusBadge() {
  const status = useBackendStatus();
  const { color, label } = CONFIG[status];

  return (
    <View style={styles.badge}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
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
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  text: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 10,
    letterSpacing: 1,
  },
});
