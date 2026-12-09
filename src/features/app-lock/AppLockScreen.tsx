import { useEffect, useEffectEvent, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { PHONE_OS } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import { authenticate, biometricKind, isAuthenticating, type UnlockResult } from "./biometrics";
import { methodName, type MethodName } from "./lock-rules";
import { appLockStrings, methodWords } from "./strings";

// Covers the whole app while it's locked (#241), laid out like the StatusScreen (round badge, big
// title, one button at the bottom). Asks for Face ID / fingerprint as soon as it shows; the button
// is there for another try after "Cancel".
export function AppLockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const { colors } = useTheme();
  const s = useStrings(appLockStrings);
  const common = useStrings(commonStrings);
  const [method, setMethod] = useState<MethodName>("generic");
  const [message, setMessage] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  function showResult(result: UnlockResult) {
    switch (result) {
      case "unlocked":
      // The phone has no Face ID, fingerprint or code any more, so there's nothing to check
      // with; keeping the lock would shut the person out of their own app.
      case "unavailable":
        onUnlocked();
        return;
      case "cancelled":
        setMessage(null);
        return;
      case "too-many-tries":
        setMessage(s.tooManyTries);
        return;
      case "failed":
        setMessage(s.couldNotUnlock);
        return;
    }
  }

  // One prompt at a time: the phone cancels a second one, which would look like a failure.
  function ask(): Promise<UnlockResult> | null {
    return isAuthenticating() ? null : authenticate(s.unlockPrompt, common.cancel);
  }

  async function handlePress() {
    const asking = ask();
    if (asking === null) {
      return;
    }
    setMessage(null);
    setIsChecking(true);
    try {
      showResult(await asking);
    } finally {
      setIsChecking(false);
    }
  }

  // Asks by itself whenever the lock screen comes into view: when it shows, and when the person
  // comes back to the app after leaving it locked. Never while the app is in the background (an
  // iPhone can start it there for an arrival at uni): the phone would refuse, so it waits.
  // Face ID's own prompt only makes the app "inactive", not "background", so closing the prompt
  // doesn't open it again.
  const askBySelf = useEffectEvent(() => {
    void ask()?.then(showResult);
  });
  useEffect(() => {
    let isOutOfView = AppState.currentState !== "active";
    if (!isOutOfView) {
      askBySelf();
    }
    const subscription = AppState.addEventListener("change", (state) => {
      // Android's "use your PIN" screen counts as leaving the app; that trip isn't one.
      if (state !== "active" && state !== "inactive" && !isAuthenticating()) {
        isOutOfView = true;
      } else if (state === "active" && isOutOfView) {
        isOutOfView = false;
        askBySelf();
      }
    });
    biometricKind()
      .then((kind) => setMethod(methodName(kind, PHONE_OS)))
      .catch(() => setMethod("generic"));
    return () => subscription.remove();
  }, []);

  const words = methodWords(s, method);

  return (
    <SafeAreaView style={[StyleSheet.absoluteFill, styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.page}>
        <View style={[styles.badge, { backgroundColor: colors.surfaceMuted }]}>
          <Icon name={{ ios: "lock.fill", android: "lock" }} color={colors.primary} size={64} />
        </View>
        <AppText variant="hero" style={styles.center} accessibilityRole="header">
          {s.lockedTitle}
        </AppText>
        <AppText variant="body" tone="muted" style={[styles.center, styles.text]}>
          {s.lockedText}
        </AppText>
        {message !== null && (
          <AppText variant="body" tone="danger" style={[styles.center, styles.text]} accessibilityLiveRegion="polite">
            {message}
          </AppText>
        )}
      </View>
      <View style={styles.buttons}>
        <Button title={s.unlockWith(words)} onPress={handlePress} disabled={isChecking} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  // Above the update banner and everything else in the root view.
  screen: { zIndex: 10, elevation: 10 },
  page: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 20 },
  badge: { width: 128, height: 128, borderRadius: 64, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  center: { textAlign: "center" },
  text: { lineHeight: 24 },
  buttons: { paddingHorizontal: 24, paddingBottom: 24, gap: 8 },
});
