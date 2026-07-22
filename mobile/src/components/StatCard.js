import { View, Text, StyleSheet } from "react-native";
import { colors, fonts } from "../theme";

export default function StatCard({ value, label, color = colors.textPrimary }) {
  return (
    <View style={styles.card}>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    padding: 13,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  value: {
    fontFamily: fonts.monoSemiBold,
    fontSize: 22,
    fontVariant: ["tabular-nums"],
  },
  label: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
