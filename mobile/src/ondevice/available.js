// On-device scanning needs native modules (vision-camera/TFLite) that only exist
// in the EAS dev/production build — in Expo Go these requires throw and the app
// falls back to the server-detection LiveScanScreen instead.
export let onDeviceScanAvailable = false;
export let OnDeviceScanScreen = null;

// Safely detect Expo Go environment
const isExpoGo = Boolean(
  typeof global !== "undefined" &&
    (global.__expo?.manifest || global.ExpoModules?.ExpoGo || global.__EXPO_NOT_DEV__)
);

if (!isExpoGo) {
  try {
    const VisionCamera = require("react-native-vision-camera");
    if (VisionCamera && VisionCamera.Camera) {
      VisionCamera.Camera.getAvailableCameraDevices();
      OnDeviceScanScreen = require("../screens/OnDeviceScanScreen").default;
      onDeviceScanAvailable = true;
    }
  } catch (e) {
    OnDeviceScanScreen = null;
    onDeviceScanAvailable = false;
  }
}
