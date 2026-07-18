import { useEffect, useState } from "react";
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts } from "../theme";
import { getSessionById } from "../storage/sessions";
import { summarizeSession, positionLabel } from "../grading";
import StatCard from "../components/StatCard";
import DefectRow from "../components/DefectRow";
import GradeBadge from "../components/GradeBadge";

function formatDuration(ms) {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${seconds}s`;
}

function showExportStub() {
  Alert.alert("Export", "Report export lands in a later module — this is a placeholder for now.");
}

export default function ResultsScreen({ route, navigation }) {
  const { sessionId } = route.params;
  const [session, setSession] = useState(null);

  useEffect(() => {
    getSessionById(sessionId).then(setSession);
  }, [sessionId]);

  if (!session) {
    return <SafeAreaView style={styles.container} />;
  }

  const summary = summarizeSession(session);
  const barMax = 56;
  const markerPct = Math.min(100, (summary.pointsPer100Yd2 / barMax) * 100);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.popToTop()}>
            <Text style={styles.backArrow}>‹</Text>
          </Pressable>
          <View style={styles.headerInfo}>
            <Text style={styles.rollId}>{session.rollId}</Text>
            <Text style={styles.rollMeta}>
              {session.fabricType} · {session.roll.lengthM.toFixed(1)} m
            </Text>
          </View>
          <Text style={styles.duration}>{formatDuration(session.elapsedMs)}</Text>
        </View>

        <View style={styles.gradeHero}>
          <View style={styles.gradeHeroTop}>
            <View>
              <Text style={styles.gradeLabel}>4-POINT GRADE (ESTIMATE)</Text>
              <Text style={[styles.gradeLetter, { color: summary.grade.color }]}>{summary.grade.letter}</Text>
            </View>
            <View style={styles.gradeHeroRight}>
              <GradeBadge verdict={summary.grade.verdict} color={summary.grade.color} />
              <View style={{ alignItems: "flex-end" }}>
                <Text style={styles.pointsValue}>{summary.pointsPer100Yd2}</Text>
                <Text style={styles.pointsUnit}>points / 100 yd²</Text>
              </View>
            </View>
          </View>

          <View style={styles.segmentBar}>
            <View style={[styles.segment, { flex: 34, backgroundColor: colors.success }]} />
            <View style={[styles.segment, { flex: 30, backgroundColor: colors.accent }]} />
            <View style={[styles.segment, { flex: 22, backgroundColor: colors.warning }]} />
            <View style={[styles.segment, { flex: 14, backgroundColor: colors.danger }]} />
          </View>
          <View style={styles.segmentLabels}>
            <Text style={styles.segmentLabelText}>A</Text>
            <Text style={[styles.segmentLabelText, { color: colors.accent }]}>▲ {summary.pointsPer100Yd2}</Text>
            <Text style={styles.segmentLabelText}>FAIL &gt;40</Text>
          </View>
        </View>

        <View style={styles.statRow}>
          <StatCard value={summary.defectCount} label="defects" />
          <StatCard value={summary.majorCount} label="major" color={colors.danger} />
          <StatCard value={summary.minorCount} label="minor" color={colors.warning} />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>DEFECT LOG</Text>
          <Text style={styles.sectionCount}>{summary.defectCount} items</Text>
        </View>

        <View style={styles.defectList}>
          {session.detections.map((detection, index) => (
            <DefectRow
              key={index}
              detection={detection}
              meta={`${detection.atProgressM.toFixed(1)} m · ${positionLabel(detection)}`}
            />
          ))}
          {summary.defectCount === 0 && <Text style={styles.emptyText}>No defects detected on this roll.</Text>}
        </View>

        <View style={styles.exportRow}>
          <Pressable style={styles.exportPrimary} onPress={showExportStub}>
            <Text style={styles.exportPrimaryText}>Export report</Text>
          </Pressable>
          <Pressable style={styles.exportSecondary} onPress={showExportStub}>
            <Text style={styles.exportSecondaryText}>Share</Text>
          </Pressable>
        </View>

        <Pressable style={styles.newScanButton} onPress={() => navigation.popToTop()}>
          <Text style={styles.newScanButtonText}>Start another scan</Text>
        </Pressable>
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
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  backArrow: {
    fontSize: 28,
    color: colors.textPrimary,
    fontFamily: fonts.body,
  },
  headerInfo: {
    flex: 1,
  },
  rollId: {
    fontFamily: fonts.bodyBold,
    fontSize: 17,
    color: colors.textPrimary,
  },
  rollMeta: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.textSecondary,
  },
  duration: {
    fontFamily: fonts.mono,
    fontSize: 10,
    color: colors.textSecondary,
  },
  gradeHero: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
  },
  gradeHeroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  gradeLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.textSecondary,
  },
  gradeLetter: {
    fontFamily: fonts.headingBlack,
    fontSize: 68,
    marginTop: 4,
  },
  gradeHeroRight: {
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 12,
  },
  pointsValue: {
    fontFamily: fonts.monoMedium,
    fontSize: 24,
    color: colors.textPrimary,
  },
  pointsUnit: {
    fontFamily: fonts.body,
    fontSize: 10,
    color: colors.textSecondary,
  },
  segmentBar: {
    flexDirection: "row",
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginTop: 16,
  },
  segment: {
    height: "100%",
  },
  segmentLabels: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 6,
  },
  segmentLabelText: {
    fontFamily: fonts.mono,
    fontSize: 9,
    color: colors.textSecondary,
  },
  statRow: {
    flexDirection: "row",
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.textPrimary,
    letterSpacing: 0.5,
  },
  sectionCount: {
    fontFamily: fonts.mono,
    fontSize: 11,
    color: colors.accent,
  },
  defectList: {
    gap: 8,
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    paddingVertical: 12,
  },
  exportRow: {
    flexDirection: "row",
    gap: 10,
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
    width: 100,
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
  newScanButton: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  newScanButtonText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
