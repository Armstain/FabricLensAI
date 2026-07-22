import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts, CLASS_COLORS } from "../theme";
import { listSessions } from "../storage/sessions";
import { summarizeSession, gradeFromPoints } from "../grading";
import StatCard from "../components/StatCard";

function showExportStub() {
  Alert.alert("Export", "Report export lands in a later module — this is a placeholder for now.");
}

export default function DashboardScreen() {
  const [sessions, setSessions] = useState([]);

  useFocusEffect(
    useCallback(() => {
      listSessions().then(setSessions);
    }, [])
  );

  if (sessions.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.header}>
          <Text style={styles.title}>Roll Dashboard</Text>
        </View>
        <Text style={styles.emptyText}>Run a scan to see batch KPIs and defect maps here.</Text>
      </SafeAreaView>
    );
  }

  const summaries = sessions.map((s) => ({ session: s, summary: summarizeSession(s) }));
  const passCount = summaries.filter((x) => x.summary.grade.verdict !== "FAIL").length;
  const passRate = Math.round((passCount / sessions.length) * 100);
  const avgPoints = summaries.reduce((sum, x) => sum + x.summary.pointsPer100Yd2, 0) / sessions.length;
  const avgGrade = gradeFromPoints(avgPoints);

  const mostRecent = summaries[0];
  const roll = mostRecent.session.roll;
  const detections = mostRecent.session.detections;

  const classTotals = {};
  for (const { summary } of summaries) {
    for (const [cls, count] of Object.entries(summary.byClass)) {
      classTotals[cls] = (classTotals[cls] || 0) + count;
    }
  }
  const maxClassTotal = Math.max(1, ...Object.values(classTotals));

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => (f * roll.lengthM).toFixed(1));

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>Roll Dashboard</Text>
          <Text style={styles.subtitle}>{sessions.length} rolls scanned</Text>
        </View>

        <View style={styles.kpiRow}>
          <StatCard value={sessions.length} label="rolls" />
          <StatCard value={`${passRate}%`} label="pass rate" color={colors.success} />
          <StatCard value={avgGrade.letter} label="avg grade" color={avgGrade.color} />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardTitle}>{mostRecent.session.rollId} · defect map</Text>
              <Text style={styles.cardSubtitle}>
                {mostRecent.session.fabricType} · {roll.lengthM.toFixed(1)} m · {roll.widthM.toFixed(1)} m wide
              </Text>
            </View>
            <Text style={[styles.gradeLetterSmall, { color: mostRecent.summary.grade.color }]}>
              {mostRecent.summary.grade.letter}
            </Text>
          </View>

          <View style={styles.rollStrip}>
            {detections.map((detection, index) => {
              const fraction = roll.lengthM > 0 ? detection.atProgressM / roll.lengthM : 0;
              const color = CLASS_COLORS[detection.class] || colors.accent;
              const top = index % 2 === 0 ? 14 : 44;
              return (
                <View
                  key={index}
                  style={[
                    styles.rollDot,
                    { left: `${Math.min(98, fraction * 100)}%`, top, backgroundColor: color, shadowColor: color },
                  ]}
                />
              );
            })}
          </View>
          <View style={styles.rulerRow}>
            {ticks.map((t, i) => (
              <Text key={i} style={styles.rulerText}>
                {t}m
              </Text>
            ))}
          </View>

          <View style={styles.legendRow}>
            {Object.entries(mostRecent.summary.byClass).map(([cls, count]) => (
              <View key={cls} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: CLASS_COLORS[cls] || colors.accent }]} />
                <Text style={styles.legendText}>
                  {count} {cls.toLowerCase()}
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Defects by type · all scans</Text>
          <View style={{ gap: 12, marginTop: 14 }}>
            {Object.entries(classTotals).map(([cls, count]) => (
              <View key={cls}>
                <View style={styles.barLabelRow}>
                  <Text style={styles.barLabel}>{cls}</Text>
                  <Text style={styles.barValue}>{count}</Text>
                </View>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${(count / maxClassTotal) * 100}%`, backgroundColor: CLASS_COLORS[cls] || colors.accent },
                    ]}
                  />
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.exportRow}>
          <Pressable style={({ pressed }) => [styles.exportSecondary, pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 }]} onPress={showExportStub}>
            <Text style={styles.exportSecondaryText}>Export CSV</Text>
          </Pressable>
          <Pressable style={({ pressed }) => [styles.exportPrimary, pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 }]} onPress={showExportStub}>
            <Text style={styles.exportPrimaryText}>Export PDF</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    padding: 16,
    gap: 14,
  },
  header: {
    marginBottom: 2,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 24,
    color: colors.textPrimary,
  },
  subtitle: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 3,
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    marginTop: 24,
    paddingHorizontal: 20,
  },
  kpiRow: {
    flexDirection: "row",
    gap: 10,
  },
  card: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  cardTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.textPrimary,
  },
  cardSubtitle: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.textSecondary,
    marginTop: 2,
  },
  gradeLetterSmall: {
    fontFamily: fonts.headingBlack,
    fontSize: 22,
  },
  rollStrip: {
    position: "relative",
    height: 78,
    borderRadius: 8,
    backgroundColor: "#bcae90",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.3)",
  },
  rollDot: {
    position: "absolute",
    width: 12,
    height: 12,
    borderRadius: 6,
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
  rulerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 7,
  },
  rulerText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.textSecondary,
  },
  legendRow: {
    flexDirection: "row",
    gap: 16,
    marginTop: 14,
    flexWrap: "wrap",
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.textMono,
  },
  barLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  barLabel: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.textMono,
  },
  barValue: {
    fontFamily: fonts.mono,
    fontSize: 12,
    color: colors.textPrimary,
  },
  barTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  barFill: {
    height: "100%",
    borderRadius: 4,
  },
  exportRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 20,
  },
  exportPrimary: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  exportPrimaryText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.bg,
  },
  exportSecondary: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
  },
  exportSecondaryText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textPrimary,
  },
});
