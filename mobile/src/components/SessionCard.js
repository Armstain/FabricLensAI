import { Pressable, View, Text, StyleSheet } from "react-native";
import { colors, fonts } from "../theme";
import { summarizeSession } from "../grading";

function formatTime(ms) {
  const date = new Date(ms);
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export default function SessionCard({ session, onPress }) {
  const summary = summarizeSession(session);
  const { grade } = summary;

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View
        style={[
          styles.gradeChip,
          { backgroundColor: `${grade.color}26`, borderColor: `${grade.color}66` },
        ]}
      >
        <Text style={[styles.gradeLetter, { color: grade.color }]}>{grade.letter}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.rollId}>{session.rollId}</Text>
        <Text style={styles.meta}>
          {session.fabricType} · {session.roll.lengthM.toFixed(1)} m · {formatTime(session.startedAt)}
        </Text>
      </View>
      <View style={styles.trailing}>
        <Text style={[styles.verdict, { color: grade.color }]}>{grade.verdict}</Text>
        <Text style={styles.defectCount}>{summary.defectCount} defects</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    padding: 13,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gradeChip: {
    width: 44,
    height: 44,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  gradeLetter: {
    fontFamily: fonts.headingBlack,
    fontSize: 20,
  },
  info: {
    flex: 1,
  },
  rollId: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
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
  verdict: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
  },
  defectCount: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
});
