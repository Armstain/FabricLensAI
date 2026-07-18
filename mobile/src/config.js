// Update this if the backend machine's IP changes (find it with `ipconfig` on the backend host).
// Must be a LAN IP reachable from the phone, not 127.0.0.1/localhost.
export const API_BASE_URL = "http://192.168.1.148:8000";

// Small buffer between one detect round-trip finishing and the next capture firing
// (continuous scan) — just enough to let the camera hardware settle, not a fixed cadence.
export const CAPTURE_GAP_MS = 150;
