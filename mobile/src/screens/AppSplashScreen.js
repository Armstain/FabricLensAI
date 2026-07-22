import { View, Image, Text, StyleSheet } from "react-native";
import { colors, fonts } from "../theme";

export default function AppSplashScreen() {
  return (
    <View style={styles.container}>
      <Image
        source={require("../../assets/images/MascoLogo_Original.png")}
        style={styles.logo}
        resizeMode="contain"
      />
      <Text style={styles.title}>Masco Fabric Fault Detection</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
    gap: 18,
    paddingHorizontal: 32,
  },
  logo: {
    width: 180,
    height: 180,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 18,
    color: colors.accent,
    textAlign: "center",
    letterSpacing: 0.3,
  },
});
