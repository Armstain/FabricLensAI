export const colors = {
  bg: "#0b0c0e",
  bgGradientTop: "#17191d",
  card: "#16181c",
  cardAlt: "#141619",
  border: "rgba(255,255,255,0.08)",
  borderStrong: "rgba(255,255,255,0.16)",
  accent: "#ffc400",
  accentHover: "#ffd54a",
  danger: "#ff453a",
  warning: "#ffb020",
  success: "#2fd16b",
  info: "#5ec8ff",
  textPrimary: "#f4f5f7",
  textSecondary: "#8b919c",
  textMuted: "#6f757f",
  textMono: "#c8cdd5",
};

// Real classes served by the backend model (models/my_model.pt): Hole, Missing Yarn, Spot.
export const CLASS_COLORS = {
  Hole: colors.danger,
  "Missing Yarn": colors.warning,
  Spot: colors.info,
};

export const fonts = {
  heading: "Archivo_800ExtraBold",
  headingBlack: "Archivo_900Black",
  bodyMedium: "Archivo_500Medium",
  bodySemiBold: "Archivo_600SemiBold",
  bodyBold: "Archivo_700Bold",
  body: "Archivo_400Regular",
  mono: "IBMPlexMono_400Regular",
  monoMedium: "IBMPlexMono_500Medium",
  monoSemiBold: "IBMPlexMono_600SemiBold",
};
