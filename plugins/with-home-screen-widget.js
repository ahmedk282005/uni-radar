// The Android home-screen widget "Friends at uni" (#29), drawn by src/features/widget/FriendsWidget.tsx.
//
// Only expo-widgets' Android half: its full plugin would also add an iPhone widget extension
// (new App Group, signing and provisioning), and the iPhone widget comes later. package.json
// keeps expo-widgets out of the iPhone app too (expo.autolinking.ios.exclude). The require path
// below is inside expo-widgets, which is why package.json pins it to one exact version: check
// that this file still exists when upgrading it.
//
// Plain JS for the same reason as with-work-manager-keep-rules.js (config plugins run in Node).
const fs = require("node:fs");
const path = require("node:path");
const { AndroidConfig, withDangerousMod } = require("expo/config-plugins");
const withAndroidWidgets = require("expo-widgets/plugin/build/android/withAndroidWidgets").default;

// Must match WIDGET_NAME in src/features/widget/widget-content.ts. Android needs it to be a
// Kotlin class name; the widget's provider class becomes FriendsAtUniProvider.
const NAME = "FriendsAtUni";

const WIDGET = {
  name: NAME,
  // Shown in the phone's widget list, under the app's name.
  displayName: "Friends at uni",
  description: "How many friends are at uni right now",
  android: {
    // 2 × 2 cells, resizable. minWidth/minHeight are for Android 11 and older (dp).
    minWidth: 110,
    minHeight: 110,
    targetCellWidth: 2,
    targetCellHeight: 2,
    resizeMode: "both",
    // Lets a freshly installed app's widget show "Open Uni Radar…" before the first start.
    initialLayout: "./src/features/widget/FriendsWidget.tsx",
  },
};

// expo-widgets' Android widgets can't open the app when tapped: a tap on one of their buttons
// only reaches the widget's own provider class, as a broadcast. So this provider (replacing the
// one expo-widgets writes, same name) opens Uni Radar on a tap, like its icon does. Android
// lets it, because the tap comes from the home screen (launchers grant that to widget taps).
function providerSource(androidPackage) {
  return `package ${androidPackage}

import android.content.Context
import android.content.Intent
import expo.modules.widgets.ExpoWidgetsAppWidgetProvider

// Written by plugins/with-home-screen-widget.js: a tap on the widget opens the app.
class ${NAME}Provider : ExpoWidgetsAppWidgetProvider(${JSON.stringify(NAME)}) {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == "expo.modules.widgets.ACTION_WIDGET_INTERACTION") {
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
      if (launch != null) {
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED)
        try {
          context.startActivity(launch)
          return
        } catch (e: RuntimeException) {
          // Not allowed or not found: fall back to the widget's own handling (it redraws).
        }
      }
    }
    super.onReceive(context, intent)
  }
}
`;
}

// Mods of the same kind run in reverse order of registration, so this one, registered before
// expo-widgets' plugin, runs after it and overwrites the provider file it has just written.
function withProviderThatOpensApp(config) {
  return withDangerousMod(config, [
    "android",
    (mod) => {
      const androidPackage = AndroidConfig.Package.getPackage(mod);
      const file = path.join(
        mod.modRequest.platformProjectRoot,
        "app/src/main/java",
        ...androidPackage.split("."),
        `${NAME}Provider.kt`,
      );
      // Opened once and replaced through that handle ("r+" fails if the file is missing), rather
      // than checked first and written after, so nothing can swap the file in between.
      let handle;
      try {
        handle = fs.openSync(file, "r+");
      } catch (error) {
        if (error.code === "ENOENT") {
          throw new Error(`with-home-screen-widget: expo-widgets didn't write ${file}; check the plugin order.`);
        }
        throw error;
      }
      try {
        fs.ftruncateSync(handle, 0);
        fs.writeSync(handle, providerSource(androidPackage), 0);
      } finally {
        fs.closeSync(handle);
      }
      return mod;
    },
  ]);
}

module.exports = function withHomeScreenWidget(config) {
  const withOpening = withProviderThatOpensApp(config);
  return withAndroidWidgets(withOpening, { enablePushNotifications: false, widgets: [WIDGET] });
};
