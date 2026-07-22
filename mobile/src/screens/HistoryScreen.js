import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors, fonts } from "../theme";
import { listSessions } from "../storage/sessions";
import { summarizeSession } from "../grading";
import SessionCard from "../components/SessionCard";

const FILTERS = ["All", "Pass", "Fail", "Today"];

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function dayLabel(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(date, now)) return "TODAY";
  if (isSameDay(date, yesterday)) return "YESTERDAY";
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" }).toUpperCase();
}

export default function HistoryScreen({ navigation }) {
  const [sessions, setSessions] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  useFocusEffect(
    useCallback(() => {
      listSessions().then(setSessions);
    }, [])
  );

  const now = new Date();
  const todayCount = sessions.filter((s) => isSameDay(new Date(s.startedAt), now)).length;

  const filtered = sessions.filter((session) => {
    const query = search.trim().toLowerCase();
    if (query && !session.rollId.toLowerCase().includes(query) && !session.fabricType.toLowerCase().includes(query)) {
      return false;
    }
    if (filter === "Today" && !isSameDay(new Date(session.startedAt), now)) return false;
    if (filter === "Pass" && summarizeSession(session).grade.verdict !== "PASS") return false;
    if (filter === "Fail" && summarizeSession(session).grade.verdict !== "FAIL") return false;
    return true;
  });

  let lastLabel = null;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
        <Text style={styles.subtitle}>
          {sessions.length} sessions · {todayCount} today
        </Text>
      </View>

      <View style={styles.searchBox}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search roll ID or fabric…"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.chipsRow}>
        {FILTERS.map((f) => (
          <Pressable
            key={f}
            style={({ pressed }) => [styles.chip, filter === f && styles.chipActive, pressed && { transform: [{ scale: 0.95 }] }]}
            onPress={() => setFilter(f)}
          >
            <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.list}>
        {filtered.map((session) => {
          const label = dayLabel(session.startedAt);
          const showLabel = label !== lastLabel;
          lastLabel = label;

          return (
            <View key={session.id}>
              {showLabel && <Text style={styles.dayLabel}>{label}</Text>}
              <SessionCard
                session={session}
                onPress={() => navigation.navigate("Results", { sessionId: session.id })}
              />
            </View>
          );
        })}
        {filtered.length === 0 && <Text style={styles.emptyText}>No scan sessions match this filter yet.</Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 4,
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
  searchBox: {
    marginHorizontal: 16,
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textPrimary,
  },
  chipsRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipText: {
    fontFamily: fonts.monoMedium,
    fontSize: 11,
    color: colors.textMono,
  },
  chipTextActive: {
    color: colors.bg,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 9,
  },
  dayLabel: {
    fontFamily: fonts.mono,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.textMuted,
    marginTop: 10,
    marginBottom: 4,
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: "center",
    paddingVertical: 24,
  },
});
