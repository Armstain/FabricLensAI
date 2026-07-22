const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Let Metro bundle the .tflite model as a static asset (baked into the APK)
// instead of the app fetching it from the backend over the network at runtime.
config.resolver.assetExts.push("tflite");

module.exports = config;
