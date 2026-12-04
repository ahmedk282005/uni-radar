import type { ConfigContext, ExpoConfig } from "expo/config";
import { withAndroidManifest, type ConfigPlugin } from "expo/config-plugins";

// Only for the emulator lab (scripts/geofence-lab): release builds then talk plain HTTP to the
// local Supabase on the Mac. Never set UNI_RADAR_LAB for a build that goes onto a real phone.
const withLabCleartext: ConfigPlugin = (config) =>
  withAndroidManifest(config, (mod) => {
    const application = mod.modResults.manifest.application?.[0];
    if (application) {
      application.$["android:usesCleartextTraffic"] = "true";
    }
    return mod;
  });

// Everything else lives in app.json; this file only adds the lab switch.
export default ({ config }: ConfigContext): ExpoConfig => {
  const base = config as ExpoConfig;
  // Web build for GitHub Pages (scripts/build-web.sh): the app lives under /uni-radar/app.
  // Only set while exporting the web version, so phone builds never change because of it.
  const webBaseUrl = process.env.UNI_RADAR_WEB_BASE_URL;
  if (webBaseUrl) {
    return { ...base, experiments: { ...base.experiments, baseUrl: webBaseUrl } };
  }
  if (process.env.UNI_RADAR_LAB !== "1") {
    return base;
  }
  // Lab builds run the JS they were built with, never an update meant for friends' phones.
  return { ...withLabCleartext(base), updates: { ...base.updates, enabled: false } };
};
