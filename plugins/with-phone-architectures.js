// Builds native code only for real phones' CPUs. Expo's default also includes x86 and x86_64,
// which only emulators and Chromebooks use, and every architecture is a full copy of all
// native libraries: the APK was 108 MB with four. armeabi-v7a stays for older 32-bit phones.
// Lab builds on the Apple-silicon emulator pass -PreactNativeArchitectures=arm64-v8a, which
// overrides this.
// Plain JS for the same reason as with-work-manager-keep-rules.js (config plugins run in Node).
const { withGradleProperties } = require("expo/config-plugins");

const KEY = "reactNativeArchitectures";
const ARCHITECTURES = "armeabi-v7a,arm64-v8a";

module.exports = function withPhoneArchitectures(config) {
  return withGradleProperties(config, (mod) => {
    const others = mod.modResults.filter((item) => !(item.type === "property" && item.key === KEY));
    mod.modResults = [...others, { type: "property", key: KEY, value: ARCHITECTURES }];
    return mod;
  });
};
