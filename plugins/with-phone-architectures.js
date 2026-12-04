// Builds native code only for 64-bit ARM, the CPU of every tester's phone. Expo's default also
// includes x86 and x86_64 (emulators, Chromebooks) and armeabi-v7a (old 32-bit phones), and
// every architecture is a full copy of all native libraries: the APK was 108 MB with four.
// A 32-bit phone can't install the app; add armeabi-v7a back if one ever needs it.
// Lab builds on the Apple-silicon emulator pass -PreactNativeArchitectures=arm64-v8a, which
// overrides this.
// Plain JS for the same reason as with-work-manager-keep-rules.js (config plugins run in Node).
const { withGradleProperties } = require("expo/config-plugins");

const KEY = "reactNativeArchitectures";
const ARCHITECTURES = "arm64-v8a";

module.exports = function withPhoneArchitectures(config) {
  return withGradleProperties(config, (mod) => {
    const others = mod.modResults.filter((item) => !(item.type === "property" && item.key === KEY));
    mod.modResults = [...others, { type: "property", key: KEY, value: ARCHITECTURES }];
    return mod;
  });
};
