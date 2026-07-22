import { useEffect, useState, useCallback } from "react";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import {
  Archivo_400Regular,
  Archivo_500Medium,
  Archivo_600SemiBold,
  Archivo_700Bold,
  Archivo_800ExtraBold,
  Archivo_900Black,
} from "@expo-google-fonts/archivo";
import {
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
  IBMPlexMono_600SemiBold,
} from "@expo-google-fonts/ibm-plex-mono";

import { Ionicons } from "@expo/vector-icons";
import { colors, fonts } from "./src/theme";
import AppSplashScreen from "./src/screens/AppSplashScreen";
import NewScanScreen from "./src/screens/NewScanScreen";
import LiveScanScreen from "./src/screens/LiveScanScreen";
import ResultsScreen from "./src/screens/ResultsScreen";
import HistoryScreen from "./src/screens/HistoryScreen";
import DashboardScreen from "./src/screens/DashboardScreen";

import { onDeviceScanAvailable, OnDeviceScanScreen } from "./src/ondevice/available";

SplashScreen.preventAutoHideAsync();

const Tab = createBottomTabNavigator();
const ScanStack = createNativeStackNavigator();
const HistoryStack = createNativeStackNavigator();

const navigationTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    card: colors.cardAlt,
    border: colors.border,
    primary: colors.accent,
    text: colors.textPrimary,
  },
};

function ScanStackNavigator() {
  return (
    <ScanStack.Navigator screenOptions={{ headerShown: false }}>
      <ScanStack.Screen name="NewScan" component={NewScanScreen} />
      <ScanStack.Screen name="LiveScan" component={LiveScanScreen} />
      {onDeviceScanAvailable && <ScanStack.Screen name="OnDeviceScan" component={OnDeviceScanScreen} />}
      <ScanStack.Screen name="Results" component={ResultsScreen} />
    </ScanStack.Navigator>
  );
}

function HistoryStackNavigator() {
  return (
    <HistoryStack.Navigator screenOptions={{ headerShown: false }}>
      <HistoryStack.Screen name="HistoryList" component={HistoryScreen} />
      <HistoryStack.Screen name="Results" component={ResultsScreen} />
    </HistoryStack.Navigator>
  );
}

// Minimum time the branded logo screen stays up, so it reads as an intentional
// splash rather than a flicker even when fonts load almost instantly.
const MIN_BRANDED_SPLASH_MS = 1600;

export default function App() {
  const [fontsLoaded] = useFonts({
    Archivo_400Regular,
    Archivo_500Medium,
    Archivo_600SemiBold,
    Archivo_700Bold,
    Archivo_800ExtraBold,
    Archivo_900Black,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
  });
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinTimeElapsed(true), MIN_BRANDED_SPLASH_MS);
    return () => clearTimeout(timer);
  }, []);

  const onBrandedSplashLayout = useCallback(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  if (!minTimeElapsed) {
    return <View style={{ flex: 1 }} onLayout={onBrandedSplashLayout}><AppSplashScreen /></View>;
  }

  return (
    <NavigationContainer theme={navigationTheme}>
      <StatusBar style="dark" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarStyle: {
            backgroundColor: colors.cardAlt,
            borderTopColor: colors.border,
            height: 60,
            paddingBottom: 8,
            paddingTop: 6,
          },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.bodyMedium },
          tabBarIcon: ({ color, size, focused }) => {
            let iconName;
            if (route.name === "Scan") {
              iconName = focused ? "scan" : "scan-outline";
            } else if (route.name === "History") {
              iconName = focused ? "time" : "time-outline";
            } else if (route.name === "Dashboard") {
              iconName = focused ? "stats-chart" : "stats-chart-outline";
            }
            return <Ionicons name={iconName} size={size || 22} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Scan" component={ScanStackNavigator} />
        <Tab.Screen name="History" component={HistoryStackNavigator} />
        <Tab.Screen name="Dashboard" component={DashboardScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

