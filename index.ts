// Custom entry point. When a geofence event, a background re-check or a notification button press
// arrives while the app is closed, Android starts the JavaScript without any screen, so no file in src/app/ runs.
// Background tasks therefore have to be defined here, before Expo Router starts.
import "./src/features/geofence/geofence-task";
import "./src/features/geofence/recheck-task";
// The background check for new TUNE messages (#333).
import "./src/features/tune-messages/tune-task";
// Buttons under notifications ("I'm in") pressed while the app is closed (#24).
import "./src/features/notifications/notification-task";
import "expo-router/entry";
