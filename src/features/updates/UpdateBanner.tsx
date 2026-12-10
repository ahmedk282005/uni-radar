import { useEffect, useState } from "react";
import { AccessibilityInfo, Linking, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeInUp, FadeOutUp, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { strings, useStrings } from "@/lib/i18n/strings";
import { PHONE_OS } from "@/lib/platform";
import { useReduceMotion } from "@/lib/reduce-motion";
import { useTheme } from "@/theme/ThemeProvider";

import { updateStrings } from "./strings";
import { useNewInstall } from "./use-new-install";
import { useNewVersion } from "./use-new-version";

// `ReduceMotion.Never` because the app decides itself (useReduceMotion), as in AnimatedList.
const ENTERING = FadeInUp.duration(400).reduceMotion(ReduceMotion.Never);
const EXITING = FadeOutUp.duration(250).reduceMotion(ReduceMotion.Never);

// "New version ready · Restart" over the top of every screen (#114), whenever a new version is
// waiting and the app didn't switch to it by itself, so nobody has to know that closing and
// reopening the app (or the browser tab) would get it. "Restart" switches at once; "×" hides it
// for this version, which is then used at the next start or after a break, as before.
// `isBusy`: a password-reset or email-confirmation link is being used, never offer it then.
// `isSettled`: from useAppUpdates; while it's false the app may still switch by itself, and the
// banner would only flash before that (#143).
//
// The same spot also says "New version available · Update" when a newer *install* is out (#264:
// a new APK or iPhone build, which no update over the air can bring). Update opens the download
// page or TestFlight; "×" hides it until the app is started again, since staying on the old
// install means missing every later update. A waiting restart goes first.
export function UpdateBanner({ isBusy, isSettled }: { isBusy: boolean; isSettled: boolean }) {
  const newVersion = useNewVersion(isBusy, isSettled);
  const newInstall = useNewInstall();
  const [hiddenId, setHiddenId] = useState<string | null>(null);
  const [hiddenInstall, setHiddenInstall] = useState<string | null>(null);
  const [isRestarting, setIsRestarting] = useState(false);
  const { colors } = useTheme();
  const s = useStrings(updateStrings);
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const shownId = newVersion !== null && newVersion.id !== hiddenId ? newVersion.id : null;
  const shownInstall =
    shownId === null && newInstall !== null && !isBusy && isSettled && newInstall.version !== hiddenInstall
      ? newInstall
      : null;

  // Screen readers hear about it once per version, wherever focus is.
  useEffect(() => {
    if (shownId !== null) {
      const text = strings(updateStrings);
      AccessibilityInfo.announceForAccessibility(`${text.newVersionReady} ${text.restartToUse}`);
    }
  }, [shownId]);
  const shownInstallVersion = shownInstall?.version ?? null;
  useEffect(() => {
    if (shownInstallVersion !== null) {
      const text = strings(updateStrings);
      const how = PHONE_OS === "ios" ? text.installIos : text.installAndroid;
      AccessibilityInfo.announceForAccessibility(`${text.newInstallAvailable} ${how}`);
    }
  }, [shownInstallVersion]);

  const restart = async () => {
    if (newVersion === null) {
      return;
    }
    setIsRestarting(true);
    if (!(await newVersion.restart())) {
      setIsRestarting(false);
    }
  };

  const openInstall = async () => {
    if (shownInstall === null) {
      return;
    }
    try {
      await Linking.openURL(shownInstall.url);
    } catch {
      // Nothing could open the link: the banner stays, and the invite message has the page too.
    }
  };

  return (
    // Always there (and lets taps through), so the banner can slide away when it goes.
    <View pointerEvents="box-none" style={[styles.layer, { top: insets.top + 8 }]}>
      {(shownId !== null || shownInstall !== null) && (
        <Animated.View
          key={shownId ?? `install-${shownInstall?.version}`}
          entering={reduceMotion ? undefined : ENTERING}
          exiting={reduceMotion ? undefined : EXITING}
          accessibilityLiveRegion="polite"
          style={[
            styles.banner,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              boxShadow: `0px 4px 18px ${colors.overlay}`,
            },
          ]}
        >
          <View style={[styles.stripe, { backgroundColor: colors.accent }]} />
          {shownId !== null ? (
            <>
              <View style={styles.text}>
                <AppText variant="bodyStrong">{s.newVersionReady}</AppText>
                <AppText variant="caption">{s.restartToUse}</AppText>
              </View>
              <Button title={s.restart} onPress={restart} loading={isRestarting} style={styles.restart} />
            </>
          ) : (
            <>
              <View style={styles.text}>
                <AppText variant="bodyStrong">{s.newInstallAvailable}</AppText>
                <AppText variant="caption">{PHONE_OS === "ios" ? s.installIos : s.installAndroid}</AppText>
              </View>
              <Button title={s.update} onPress={openInstall} style={styles.restart} />
            </>
          )}
          <Pressable
            onPress={() => (shownId !== null ? setHiddenId(shownId) : setHiddenInstall(shownInstall?.version ?? null))}
            accessibilityRole="button"
            accessibilityLabel={s.later}
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          >
            <Icon name={{ ios: "xmark", android: "close" }} size={20} color={colors.textMuted} />
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 12, right: 12 },
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    paddingVertical: 10,
    paddingRight: 4,
  },
  stripe: { position: "absolute", left: 0, top: 0, bottom: 0, width: 5 },
  text: { flex: 1, paddingLeft: 17 },
  restart: { minHeight: 44, paddingHorizontal: 16 },
  close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
});
