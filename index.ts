// Custom entry point. When a geofence event or a background re-check arrives while the app is
// closed, Android starts the JavaScript without any screen, so no file in src/app/ runs.
// Background tasks therefore have to be defined here, before Expo Router starts.
import "./src/features/geofence/geofence-task";
import "./src/features/geofence/recheck-task";
import "expo-router/entry";
