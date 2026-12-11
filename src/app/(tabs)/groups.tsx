import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card, SectionTitle } from "@/components/ui/Card";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { useSession } from "@/features/auth/SessionProvider";
import { FriendsSection } from "@/features/friends/FriendsSection";
import { friendStrings } from "@/features/friends/strings";
import { CreateGroupForm } from "@/features/groups/CreateGroupForm";
import { summarizeGroup } from "@/features/groups/group-summary";
import { GroupCard } from "@/features/groups/GroupCard";
import { JoinGroupForm } from "@/features/groups/JoinGroupForm";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { groupStrings } from "@/features/groups/strings";
import type { Group } from "@/features/groups/types";
import { fetchRadarMembers } from "@/features/presence/fetch-members";
import type { RadarMember } from "@/features/presence/radar";
import { useLivePresence } from "@/features/presence/use-live-presence";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

export default function Groups() {
  const router = useRouter();
  const { colors } = useTheme();
  const s = useStrings(groupStrings);
  const common = useStrings(commonStrings);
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
      setError(loadError instanceof Error ? loadError.message : strings(friendStrings).couldNotLoadFriends);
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
      {/* No group yet (e.g. after "Look around first", #268): the owner wants people nudged to
          start one with their friends, since a group is what makes the radar worth opening. */}
      {groups.length === 0 && (
        <Card style={styles.nudge}>
          <AppText variant="heading">{s.startGroupNudge}</AppText>
          <AppText variant="caption" style={styles.nudgeText}>
            {s.startGroupNudgeText}
          </AppText>
        </Card>
      )}

      {/* Friends first (#97): requests waiting for an answer belong at the top. */}
      <FriendsSection />

      {/* With only friends there are no groups to list yet; "Add a group" below still is. */}
      {groups.length > 0 && <SectionTitle title={s.yourGroups} />}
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
          <Button title={common.retry} variant="plain" onPress={load} />
        </View>
      )}

      <SectionTitle title={s.addAGroup} />
      <View style={styles.forms}>
        {/* Without a group, creating one is the step we suggest, so it comes first. */}
        {groups.length === 0 && <CreateGroupForm onCreated={handleCreated} />}
        <JoinGroupForm onJoined={handleJoined} />
        {groups.length > 0 && <CreateGroupForm onCreated={handleCreated} />}
      </View>
    </KeyboardScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  cards: { gap: 12 },
  nudge: { marginTop: 16 },
  nudgeText: { marginTop: 4 },
  error: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  errorText: { flex: 1 },
  forms: { gap: 12 },
});
