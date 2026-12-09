import { signOut } from "@/features/auth/auth-api";
import { stopCampusDetection } from "@/features/geofence/campus-detection";
import { forgetPushTokenOnSignOut } from "@/features/notifications/push-registration";
import { rememberGhostMode } from "@/features/presence/ghost-mode";
import { forgetStatusLinkToken } from "@/features/status-link/status-link-api";
import { showSignedOutOnWidget } from "@/features/widget/update-widget";

// Signing out of this phone, also after deleting the account. Throws only if signOut fails.
export async function signOutHere(): Promise<void> {
  try {
    // A signed-out phone shouldn't watch for the campus, and the next person to sign in
    // shouldn't see this user's detection log (cleared even if stopping fails).
    await stopCampusDetection();
  } catch {
    // Signing out matters more, and without a session the tasks save nothing anyway.
  }
  // Ghost mode belongs to the account; the server keeps it for the next sign-in.
  rememberGhostMode(false);
  // The next person on this device mustn't see this user's Shortcuts links. The links
  // themselves keep working: the automations live on the iPhone, not in this app.
  forgetStatusLinkToken();
  // Nor this account's number on the home-screen widget (Android, #29).
  showSignedOutOnWidget();
  // The next person on this phone mustn't get this account's notifications.
  await forgetPushTokenOnSignOut();
  await signOut();
}
