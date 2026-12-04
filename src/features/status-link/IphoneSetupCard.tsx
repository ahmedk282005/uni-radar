import "expo-sqlite/localStorage/install";

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { fetchStatusLinkCreatedAt } from "./status-link-api";

// "Not now" hides the invitation on this device for good; Settings still has it.
const DISMISSED_KEY = "uni-radar.iphone-setup-card-dismissed";

// Web version's counterpart of the app's DetectionCard: invites iPhone users to set up the
// Shortcuts automations until they have links.
export function IphoneSetupCard() {
  const router = useRouter();
  const [hasLinks, setHasLinks] = useState<boolean | null>(null);
  const [isDismissed, setIsDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === "yes");

  useFocusEffect(
    useCallback(() => {
      fetchStatusLinkCreatedAt()
        .then((createdAt) => setHasLinks(createdAt !== null))
        // Not worth an error on the radar; Settings leads to the same screen.
        .catch(() => setHasLinks(null));
    }, []),
  );

  if (hasLinks !== false || isDismissed) {
    return null;
  }
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Set your status automatically</Text>
      <Text style={styles.text}>
        On iPhone, the Shortcuts app can change your status when you arrive at campus and when you
        leave. Takes about 3 minutes.
      </Text>
      <View style={styles.actions}>
        <Pressable onPress={() => router.push("/iphone-setup")} hitSlop={8}>
          <Text style={styles.action}>Set up</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            localStorage.setItem(DISMISSED_KEY, "yes");
            setIsDismissed(true);
          }}
          hitSlop={8}
        >
          <Text style={styles.secondary}>Not now</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { margin: 12, padding: 14, borderRadius: 12, backgroundColor: "#e8f0fe" },
  title: { fontSize: 16, fontWeight: "600" },
  text: { marginTop: 4, fontSize: 14, lineHeight: 20, color: "#444444" },
  actions: { flexDirection: "row", gap: 24, marginTop: 10 },
  action: { fontSize: 16, fontWeight: "600", color: "#1a73e8" },
  secondary: { fontSize: 16, color: "#666666" },
});
