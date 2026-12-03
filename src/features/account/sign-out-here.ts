import { signOut } from "@/features/auth/auth-api";
import { stopCampusDetection } from "@/features/geofence/campus-detection";
import { rememberGhostMode } from "@/features/presence/ghost-mode";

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
  await signOut();
}
