import { Stack } from "expo-router";
import { ActivityIndicator, Button, StyleSheet, Text, View } from "react-native";

import { SessionProvider, useSession } from "@/features/auth/SessionProvider";
import { SignOutButton } from "@/features/account/SignOutButton";
import { useDetectionUpkeep } from "@/features/geofence/use-detection-upkeep";
import { useAppUpdates } from "@/features/updates/use-app-updates";
import { MyGroupsProvider, useMyGroups } from "@/features/groups/MyGroupsProvider";
import { OnboardingProvider, useOnboarding } from "@/features/onboarding/OnboardingProvider";
import { IS_WEB } from "@/lib/platform";

export default function RootLayout() {
  return (
    <OnboardingProvider>
      <SessionProvider>
        {/* Inside SessionProvider because it needs to know who is signed in. */}
        <MyGroupsProvider>
          {/* On a laptop the web version stays a phone-sized column instead of stretching. */}
          <View style={IS_WEB ? styles.webColumn : styles.fill}>
            <RootNavigator />
          </View>
        </MyGroupsProvider>
      </SessionProvider>
    </OnboardingProvider>
  );
}

// A separate component because the hooks below only work *inside* the providers.
function RootNavigator() {
  const { session, isLoading: isSessionLoading } = useSession();
  const { introSeen } = useOnboarding();
  const { groups, isLoading: isGroupLoading, error: groupError, reload } = useMyGroups();

  const isSignedIn = session !== null;
  const hasGroup = groups.length > 0;

  useDetectionUpkeep(isSignedIn);
  useAppUpdates();

  // Until we know who is signed in and whether they have a group, we don't know which
  // screens to allow — so show a spinner instead of guessing.
  if (isSessionLoading || (isSignedIn && isGroupLoading)) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (isSignedIn && groupError !== null) {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorText}>{groupError}</Text>
        <Button title="Try again" onPress={reload} />
        <View style={styles.signOut}>
          <SignOutButton />
        </View>
      </View>
    );
  }

  // Stack.Protected hides screens whose guard is false; when the state changes,
  // Expo Router moves the user to a screen that is allowed. Exactly one guard is true.
  return (
    <Stack>
      <Stack.Protected guard={isSignedIn && hasGroup}>
        {/* The tabs bring their own headers. When a guard turns false, Expo Router falls back to
            the allowed screen with the shortest name, but a group like "(tabs)" always comes
            first, so signing in lands on the radar. */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Uni Radar" }} />
        <Stack.Screen name="group/[id]" options={{ title: "Group" }} />
        <Stack.Screen name="location-permission" options={{ title: "Automatic detection" }} />
        <Stack.Screen name="detection-log" options={{ title: "Detection log" }} />
        <Stack.Screen name="iphone-setup" options={{ title: "Automatic on iPhone" }} />
      </Stack.Protected>
      <Stack.Protected guard={isSignedIn && !hasGroup}>
        <Stack.Screen
          name="group-setup"
          options={{ title: "Your group", headerRight: () => <SignOutButton /> }}
        />
      </Stack.Protected>

      <Stack.Protected guard={!isSignedIn && !introSeen}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!isSignedIn && introSeen}>
        <Stack.Screen name="sign-in" options={{ title: "Uni Radar" }} />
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
    backgroundColor: "#ffffff",
  },
  errorText: {
    marginBottom: 12,
    textAlign: "center",
    color: "#666666",
  },
  signOut: {
    marginTop: 24,
  },
});
