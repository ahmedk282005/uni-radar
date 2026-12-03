// Release builds shrink the Java code (R8). expo-background-task's rules keep WorkManager's
// database class but not its constructor, so WorkManager can't create it and the app crashes
// on start ("WorkDatabase_Impl.<init>"). Found in the emulator lab; debug builds don't shrink.
// Plain JS (not TypeScript) because config plugins run in Node, and the app's TypeScript
// setup has no Node types.
const fs = require("node:fs");
const path = require("node:path");
const { withDangerousMod } = require("expo/config-plugins");

const RULE = "-keep class * extends androidx.room.RoomDatabase { <init>(); }";

module.exports = function withWorkManagerKeepRules(config) {
  return withDangerousMod(config, [
    "android",
    (mod) => {
      const file = path.join(mod.modRequest.platformProjectRoot, "app", "proguard-rules.pro");
      const rules = fs.readFileSync(file, "utf8");
      if (!rules.includes(RULE)) {
        fs.writeFileSync(
          file,
          `${rules}\n# Added by plugins/with-work-manager-keep-rules.js\n${RULE}\n`,
        );
      }
      return mod;
    },
  ]);
};
