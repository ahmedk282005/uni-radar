import { Stack } from "expo-router";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";

import { AppLockScreen } from "@/features/app-lock/AppLockScreen";
import { useAppLock } from "@/features/app-lock/use-app-lock";
import { EmailConfirmationProvider, useEmailConfirmation } from "@/features/auth/EmailConfirmationProvider";
import { PasswordRecoveryProvider, usePasswordRecovery } from "@/features/auth/PasswordRecoveryProvider";
import { SessionProvider, useSession } from "@/features/auth/SessionProvider";
import { SignOutButton } from "@/features/account/SignOutButton";
import { useDetectionUpkeep } from "@/features/geofence/use-detection-upkeep";
import { useNotificationResponses } from "@/features/notifications/notification-responses";
import { useAccountLanguage } from "@/features/auth/use-account-language";
import { usePushUpkeep } from "@/features/notifications/use-push-upkeep";
import { useReminderUpkeep } from "@/features/reminders/use-reminder-upkeep";
import { useTuneUpkeep } from "@/features/tune-messages/use-tune-upkeep";
import { UpdateBanner } from "@/features/updates/UpdateBanner";
import { useAppUpdates } from "@/features/updates/use-app-updates";
import { useAppOpenUpkeep } from "@/features/usage/use-app-open-upkeep";
import { FriendLinkSheet } from "@/features/friends/FriendLinkSheet";
import { hasSomeoneToSee } from "@/features/friends/friend-list";
import { shouldShowStartScreen } from "@/features/groups/look-around";
import { useLookedAround } from "@/features/groups/look-around-store";
import { MyFriendsProvider, useMyFriends } from "@/features/friends/MyFriendsProvider";
import { PendingFriendLinkProvider } from "@/features/friends/PendingFriendLinkProvider";
import { PeoplePhotosProvider } from "@/features/photos/PeoplePhotosProvider";
import { InviteSheet } from "@/features/groups/InviteSheet";
import { MyGroupsProvider, useMyGroups } from "@/features/groups/MyGroupsProvider";
import { PendingInviteProvider } from "@/features/groups/PendingInviteProvider";
import { needsToAcceptTerms } from "@/features/terms/terms";
import { useAcceptedTerms } from "@/features/terms/terms-store";
import { useTermsSync } from "@/features/terms/use-terms-sync";
import { OnboardingProvider, useOnboarding } from "@/features/onboarding/OnboardingProvider";
import { commonStrings } from "@/lib/i18n/common-strings";
import { navigationStrings } from "@/lib/i18n/navigation-strings";
import { useStrings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";
import { ThemeProvider, useTheme } from "@/theme/ThemeProvider";

export default function RootLayout() {
  return (
    <ThemeProvider>
      <OnboardingProvider>
        <SessionProvider>
          <PasswordRecoveryProvider>
            <EmailConfirmationProvider>
              {/* Inside SessionProvider because it needs to know who is signed in. */}
              <MyGroupsProvider>
                <MyFriendsProvider>
                  {/* Profile photos for every Avatar (#321); needs groups and friends above. */}
                  <PeoplePhotosProvider>
                    {/* Outside the guards: an invite or friend link opened before signing up is
                        kept until the account exists. */}
                    <PendingInviteProvider>
                      <PendingFriendLinkProvider>
                        <ThemedRoot />
                      </PendingFriendLinkProvider>
                    </PendingInviteProvider>
                  </PeoplePhotosProvider>
                </MyFriendsProvider>
              </MyGroupsProvider>
            </EmailConfirmationProvider>
          </PasswordRecoveryProvider>
        </SessionProvider>
      </OnboardingProvider>
    </ThemeProvider>
  );
}

// The page behind everything has the theme's colour; on a laptop the web version stays a
// phone-sized column instead of stretching.
function ThemedRoot() {
  const { colors } = useTheme();
  const { isRecovering } = usePasswordRecovery();
  const { isConfirming } = useEmailConfirmation();
  // Either email link takes over the whole app until it's dealt with.
  const isUsingLink = isRecovering || isConfirming;
  // Here rather than in RootNavigator because the update banner needs to know too: it waits
  // while the app may still switch to a new version by itself (#143).
  const { isOpening, isSettled } = useAppUpdates(isUsingLink);
  // Optional Face ID / fingerprint lock (#241): covers everything below without unmounting it,
  // so detection, notifications and the open screen carry on underneath.
  const { session, isLoading: isSessionLoading } = useSession();
  const { isLocked, unlock } = useAppLock(session !== null, isSessionLoading);
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <View style={IS_WEB ? styles.webColumn : styles.fill}>
        {/* Screen readers mustn't read out what the lock hides. */}
        <View
          style={styles.fill}
          importantForAccessibility={isLocked ? "no-hide-descendants" : "auto"}
          accessibilityElementsHidden={isLocked}
        >
          <RootNavigator isLookingForUpdate={isOpening} />
          {/* "New version ready · Restart" over whichever screen is open (#114), never while an
              email link is being used or the app is locked. */}
          <UpdateBanner isBusy={isUsingLink || isLocked} isSettled={isSettled} />
          {/* "Join this group?" and "Send a friend request?" over whichever screen is open, once
              someone is signed in. They're system windows that would show above the lock, so
              they wait until it's unlocked. */}
          {!isLocked && (
            <>
              <InviteSheet />
              <FriendLinkSheet />
            </>
          )}
        </View>
        {isLocked && <AppLockScreen onUnlocked={unlock} />}
      </View>
    </View>
  );
}

// A separate component because the hooks below only work *inside* the providers.
// `isLookingForUpdate`: at start, a new version that's on its way is used before anything shows.
function RootNavigator({ isLookingForUpdate }: { isLookingForUpdate: boolean }) {
  const s = useStrings(navigationStrings);
  const common = useStrings(commonStrings);
  const { session, isLoading: isSessionLoading } = useSession();
  const { introSeen } = useOnboarding();
  const { isRecovering } = usePasswordRecovery();
  const { isConfirming: isConfirmingLink } = useEmailConfirmation();
  // A reset link wins over a confirmation link if both somehow arrive.
  const isConfirming = isConfirmingLink && !isRecovering;
  // Either email link takes over the whole app until it's dealt with.
  const isUsingLink = isRecovering || isConfirming;
  const { groups, isLoading: isGroupLoading, error: groupError, reload } = useMyGroups();
  const { friends, incoming, outgoing, isLoading: isFriendsLoading } = useMyFriends();
  const { colors } = useTheme();

  const isSignedIn = session !== null;
  const hasGroup = groups.length > 0;
  // A group, a friend or an open friend request gets you into the app (#97): a couple needs no
  // "group of two". The friends list only matters without a group, so a group member never
  // waits for it. If it can't be loaded, the start screen says so and offers "Try again".
  const hasPeople = hasSomeoneToSee(groups.length, friends, [...incoming, ...outgoing]);
  // People who come alone (a flyer, a course chat) can use the app too (#268): the start screen
  // shows until they have people or tap "Look around first" once.
  const lookedAround = useLookedAround();
  const showsStartScreen =
    session !== null && shouldShowStartScreen({ hasPeople, lookedAround, userId: session.user.id });
  // Terms of use (#174): until they're accepted on this phone, nothing else is reachable.
  const acceptedTerms = useAcceptedTerms();
  const needsTerms = session !== null && needsToAcceptTerms(acceptedTerms, session.user.id);
  const isPeopleLoading = isGroupLoading || (!hasGroup && isFriendsLoading);

  useDetectionUpkeep(isSignedIn);
  usePushUpkeep(session?.user.id ?? null);
  useAppOpenUpkeep(session?.user.id ?? null);
  useTermsSync(session?.user.id ?? null);
  useAccountLanguage(session);
  useNotificationResponses();
  useReminderUpkeep(isSessionLoading ? null : isSignedIn);
  useTuneUpkeep(isSessionLoading ? undefined : (session?.user.id ?? null));

  // Until we know who is signed in and whether they have a group (or friends), we don't know
  // which screens to allow — so show a spinner instead of guessing.
  // While a reset link is being used, only the reset screen counts (groups don't matter yet).
  // At start, a new version that's on its way is used before anything shows (a few seconds at most).
  if (isLookingForUpdate || isSessionLoading || (isSignedIn && isPeopleLoading && !isUsingLink)) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (isSignedIn && groupError !== null && !isUsingLink) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <AppText tone="muted" style={styles.errorText}>
          {groupError}
        </AppText>
        <Button title={common.retry} onPress={reload} />
        <View style={styles.signOut}>
          <SignOutButton />
        </View>
      </View>
    );
  }

  // Stack.Protected hides screens whose guard is false; when the state changes,
  // Expo Router moves the user to a screen that is allowed. Exactly one guard is true; a
  // password-reset link (isRecovering) wins over everything else, then a confirmation link.
  return (
    <Stack
      screenOptions={{
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={isRecovering}>
        <Stack.Screen name="reset-password" options={{ title: s.newPassword }} />
      </Stack.Protected>
      <Stack.Protected guard={isConfirming}>
        <Stack.Screen name="confirm-email" options={{ title: s.confirmEmail }} />
      </Stack.Protected>

      <Stack.Protected guard={!isUsingLink && isSignedIn && needsTerms}>
        <Stack.Screen name="terms" options={{ headerShown: false, gestureEnabled: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!isUsingLink && isSignedIn && !needsTerms && !showsStartScreen}>
        {/* The tabs bring their own headers. When a guard turns false, Expo Router falls back to
            the allowed screen with the shortest name, but a group like "(tabs)" always comes
            first, so signing in lands on the radar. */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Campus Radar" }} />
        <Stack.Screen name="group/[id]" options={{ title: s.group }} />
        <Stack.Screen name="location-permission" options={{ title: s.automaticDetection }} />
        <Stack.Screen name="detection-log" options={{ title: s.detectionLog }} />
        <Stack.Screen name="iphone-setup" options={{ title: s.automaticOnIphone }} />
        <Stack.Screen name="how-it-works" options={{ title: s.howItWorks }} />
        <Stack.Screen name="campus-map" options={{ title: s.tuhhCampus }} />
        <Stack.Screen name="whats-new" options={{ headerShown: false, animation: "fade_from_bottom" }} />
        {/* Asked once (#159); no swipe-away, so it's answered with a button. */}
        <Stack.Screen
          name="everyone-question"
          options={{ headerShown: false, animation: "fade_from_bottom", gestureEnabled: false }}
        />
      </Stack.Protected>
      <Stack.Protected guard={!isUsingLink && isSignedIn && !needsTerms && showsStartScreen}>
        {/* Nobody to see yet: join or create a group, add a friend, or look around first. */}
        <Stack.Screen
          name="group-setup"
          options={{ title: s.getStarted, headerRight: () => <SignOutButton /> }}
        />
      </Stack.Protected>

      <Stack.Protected guard={!isUsingLink && !isSignedIn && !introSeen}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!isUsingLink && !isSignedIn && introSeen}>
        {/* "sign-in" is the shortest name here, so it's where the router falls back to. */}
        <Stack.Screen name="sign-in" options={{ title: "Campus Radar" }} />
        <Stack.Screen name="forgot-password" options={{ title: s.resetPassword }} />
        <Stack.Screen name="check-inbox" options={{ title: s.checkYourEmail }} />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  webColumn: { flex: 1, width: "100%", maxWidth: 520, alignSelf: "center" },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  errorText: {
    marginBottom: 12,
    textAlign: "center",
  },
  signOut: {
    marginTop: 24,
  },
});
