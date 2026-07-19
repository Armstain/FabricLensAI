// On-device scanning needs native modules (vision-camera/TFLite) that only exist
// in the EAS dev/production build — in Expo Go these requires throw and the app
// falls back to the server-detection LiveScanScreen instead.
export let onDeviceScanAvailable = false;
export let OnDeviceScanScreen = null;

try {
  require("react-native-vision-camera").Camera.getAvailableCameraDevices();
  OnDeviceScanScreen = require("../screens/OnDeviceScanScreen").default;
  onDeviceScanAvailable = true;
} catch (e) {
  OnDeviceScanScreen = null;
  onDeviceScanAvailable = false;
}
