import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { SectionTitle } from "@/components/ui/Card";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { useSession } from "@/features/auth/SessionProvider";
import { FriendsSection } from "@/features/friends/FriendsSection";
import { CreateGroupForm } from "@/features/groups/CreateGroupForm";
import { GroupCard } from "@/features/groups/GroupCard";
import { summarizeGroup } from "@/features/groups/group-summary";
import { JoinGroupForm } from "@/features/groups/JoinGroupForm";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import type { Group } from "@/features/groups/types";
import { fetchRadarMembers } from "@/features/presence/fetch-members";
import type { RadarMember } from "@/features/presence/radar";
import { useLivePresence } from "@/features/presence/use-live-presence";
import { useTheme } from "@/theme/ThemeProvider";

export default function Groups() {
  const router = useRouter();
  const { colors } = useTheme();
  const { groups, addGroup } = useMyGroups();
  const { session } = useSession();
  const userId = session?.user.id ?? null;

  // Same query as the radar; the cards are drawn at once and get their faces when it arrives.
  const [members, setMembers] = useState<RadarMember[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  // Only the newest request may update the screen (an older, slower one is thrown away).
  const latestRequest = useRef(0);

  const groupKey = groups.map((group) => group.id).join(",");

  async function load() {
    const request = ++latestRequest.current;
    try {
      const result = await fetchRadarMembers(groups.map((group) => group.id), userId);
      if (request !== latestRequest.current) return;
      setMembers(result);
      setNow(new Date());
      setError(null);
    } catch (loadError) {
      if (request !== latestRequest.current) return;
      // The cards still work without faces (name, code, invite), so this stays a small line.
      setError(loadError instanceof Error ? loadError.message : "Couldn't load your friends.");
    }
  }

  // Effects and the live subscription call the latest `load` (which knows the current groups)
  // through a ref; the subscription keeps the first function it gets.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  // Again whenever you join or leave a group.
  useEffect(() => {
    loadRef.current();
  }, [groupKey]);

  useLivePresence(() => {
    loadRef.current();
  });

  function handleJoined(group: Group) {
    addGroup(group);
    // Straight to the radar, where the new friends now show up.
    router.navigate("/");
  }

  function handleCreated(group: Group) {
    addGroup(group);
    // The detail screen shows the new invite code to share.
    router.push(`/group/${group.id}`);
  }

  return (
    <KeyboardScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {/* Friends first (#97): requests waiting for an answer belong at the top. */}
      <FriendsSection />

      {/* With only friends there are no groups to list yet; "Add a group" below still is. */}
      {groups.length > 0 && <SectionTitle title="Your groups" />}
      <View style={styles.cards}>
        {groups.map((group) => (
          <GroupCard
            key={group.id}
            group={group}
            summary={members === null ? null : summarizeGroup(members, group.id, userId, now)}
            now={now}
            onOpen={() => router.push(`/group/${group.id}`)}
          />
        ))}
      </View>
      {error !== null && (
        <View style={styles.error}>
          <AppText variant="caption" tone="muted" style={styles.errorText}>
            {error}
          </AppText>
          <Button title="Try again" variant="plain" onPress={load} />
        </View>
      )}

      <SectionTitle title="Add a group" />
      <View style={styles.forms}>
        <JoinGroupForm onJoined={handleJoined} />
        <CreateGroupForm onCreated={handleCreated} />
      </View>
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  cards: { gap: 12 },
  error: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  errorText: { flex: 1 },
  forms: { gap: 12 },
});
