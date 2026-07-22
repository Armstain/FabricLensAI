export const colors = {
  bg: "#FFFFFF",
  bgGradientTop: "#F7F8FC",
  card: "#F3F4F9",
  cardAlt: "#ECEEF6",
  border: "rgba(5,16,84,0.10)",
  borderStrong: "rgba(5,16,84,0.20)",
  accent: "#051054",
  accentHover: "#132370",
  danger: "#DC2626",
  warning: "#D97706",
  success: "#059669",
  info: "#2563EB",
  textPrimary: "#0B1220",
  textSecondary: "#4B5768",
  textMuted: "#8A93A6",
  textMono: "#334155",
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
