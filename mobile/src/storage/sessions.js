import AsyncStorage from "@react-native-async-storage/async-storage";

const SESSIONS_KEY = "fabricai_sessions_v1";

export function generateSessionId() {
  return `session_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

export function generateRollId(existingCount) {
  return `R-${2400 + existingCount}`;
}

export async function listSessions() {
  const raw = await AsyncStorage.getItem(SESSIONS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function saveSession(session) {
  const sessions = await listSessions();
  sessions.unshift(session);
  await AsyncStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  return session;
}

export async function getSessionById(id) {
  const sessions = await listSessions();
  return sessions.find((s) => s.id === id) || null;
}
