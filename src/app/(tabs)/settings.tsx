import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import { DeleteAccountButton } from "@/features/account/DeleteAccountButton";
import { DisplayNameRow } from "@/features/account/DisplayNameRow";
import { useSession } from "@/features/auth/SessionProvider";
import { SignOutButton } from "@/features/account/SignOutButton";
import { AutoDetectBar } from "@/features/geofence/AutoDetectBar";
import { GhostModeRow } from "@/features/settings/GhostModeRow";
import { StatusLinkRow } from "@/features/status-link/StatusLinkRow";
import { VersionRow } from "@/features/updates/VersionRow";
import { IS_WEB } from "@/lib/platform";

export default function Settings() {
  const { session } = useSession();
  // Only signed-in people reach this screen (root layout); this is just for TypeScript.
  const userId = session?.user.id ?? null;
  if (userId === null) {
    return null;
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      // Without this, a tap on "Save" while the keyboard is open only closes the keyboard.
      keyboardShouldPersistTaps="handled"
    >
      <Section title="Privacy">
        <GhostModeRow userId={userId} />
      </Section>
      <Section title="Location">
        {/* The web version (iPhones for now) has no geofencing; Shortcuts links instead. */}
        {IS_WEB ? <StatusLinkRow /> : <AutoDetectBar />}
      </Section>
      <Section title="Profile">
        <DisplayNameRow userId={userId} />
      </Section>
      <Section title="Account">
        <View style={styles.signOutRow}>
          <SignOutButton />
        </View>
        <Separator />
        <DeleteAccountButton />
      </Section>
      <Section title="About">
        <VersionRow />
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f4" },
  content: { paddingVertical: 16 },
  section: { marginBottom: 24 },
  sectionTitle: {
    marginHorizontal: 16,
    marginBottom: 6,
    fontSize: 13,
    fontWeight: "600",
    color: "#666666",
    textTransform: "uppercase",
  },
  card: { backgroundColor: "#ffffff" },
  signOutRow: { paddingHorizontal: 16, paddingVertical: 14, alignItems: "flex-start" },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: "#dddddd", marginLeft: 16 },
});
