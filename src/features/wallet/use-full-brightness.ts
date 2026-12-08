import * as Brightness from "expo-brightness";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";

// While the library card is shown full screen, the screen goes to full brightness: scanners read
// a bright screen much more reliably, and people at the desk shouldn't have to find the slider.
// Android: only this app's window is brightened, and Android puts the person's own brightness
// back as soon as the app is left. iPhone: brightness is the whole phone's, so the value from
// before is put back on close and whenever the app goes to the background.
// No permission needed: that's only for changing the system setting, which this never does.
// The web version has no such control (use-full-brightness.web.ts).
export function useFullBrightness(): void {
  useEffect(() => {
    let isShown = true;
    // iPhone only: the brightness to go back to.
    let previous: number | null = null;

    async function brighten() {
      try {
        if (Platform.OS === "ios" && previous === null) {
          previous = await Brightness.getBrightnessAsync();
        }
        if (isShown) {
          await Brightness.setBrightnessAsync(1);
        }
      } catch {
        // Not being able to brighten only means the person turns it up themselves.
      }
    }

    async function restore() {
      try {
        if (Platform.OS === "android") {
          await Brightness.restoreSystemBrightnessAsync();
        } else if (previous !== null) {
          const value = previous;
          previous = null;
          await Brightness.setBrightnessAsync(value);
        }
      } catch {
        // Nothing to undo then.
      }
    }

    brighten();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        brighten();
      } else if (state === "background") {
        restore();
      }
    });
    return () => {
      isShown = false;
      subscription.remove();
      restore();
    };
  }, []);
}
