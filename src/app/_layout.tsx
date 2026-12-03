import { Link, Stack } from "expo-router";
import { ActivityIndicator, Button, Pressable, StyleSheet, Text, View } from "react-native";

import { SessionProvider, useSession } from "@/features/auth/SessionProvider";
import { SignOutButton } from "@/features/account/SignOutButton";
import { useDetectionUpkeep } from "@/features/geofence/use-detection-upkeep";
import { MyGroupProvider, useMyGroup } from "@/features/groups/MyGroupProvider";

export default function RootLayout() {
  return (
    <SessionProvider>
      {/* Inside SessionProvider because it needs to know who is signed in. */}
      <MyGroupProvider>
        <RootNavigator />
      </MyGroupProvider>
    </SessionProvider>
  );
}

// A separate component because the hooks below only work *inside* the providers.
function RootNavigator() {
  const { session, isLoading: isSessionLoading } = useSession();
  const { group, isLoading: isGroupLoading, error: groupError, reload } = useMyGroup();

  const isSignedIn = session !== null;
  const hasGroup = group !== null;

  useDetectionUpkeep(isSignedIn);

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
        <Stack.Screen
          name="index"
          options={{ title: "Who's at uni", headerRight: () => <SettingsLink /> }}
        />
        <Stack.Screen name="location-permission" options={{ title: "Automatic detection" }} />
        <Stack.Screen name="detection-log" options={{ title: "Detection log" }} />
        {/* Only with a group. When a screen's guard turns false, Expo Router falls back to the
            allowed screen with the shortest name, so "settings" here would beat "group-setup"
            after signing up. group-setup has its own sign-out and delete-account instead. */}
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
      </Stack.Protected>
      <Stack.Protected guard={isSignedIn && !hasGroup}>
        <Stack.Screen
          name="group-setup"
          options={{ title: "Your group", headerRight: () => <SignOutButton /> }}
        />
      </Stack.Protected>

      <Stack.Protected guard={!isSignedIn}>
        <Stack.Screen name="sign-in" options={{ title: "Uni Radar" }} />
      </Stack.Protected>
    </Stack>
  );
}

function SettingsLink() {
  return (
    <Link href="/settings" asChild>
      <Pressable hitSlop={8} accessibilityRole="button">
        <Text style={styles.headerLink}>Settings</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  headerLink: {
    color: "#1a73e8",
    fontSize: 16,
  },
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
