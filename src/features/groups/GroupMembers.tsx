import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { AnimatedList, AnimatedListItem } from "@/components/ui/AnimatedList";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, Divider, SectionTitle } from "@/components/ui/Card";
import { useSession } from "@/features/auth/SessionProvider";
import { ArrivalBell } from "@/features/notifications/ArrivalBell";
import { PersonSheet } from "@/features/safety/PersonSheet";
import { useArrivalBells, type ArrivalBells } from "@/features/notifications/use-arrival-bells";
import { getDisplayStatus, type DisplayStatus } from "@/features/presence/status-display";
import type { Member } from "@/features/presence/types";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import type { ThemeColors } from "@/theme/colors";
import { useTheme } from "@/theme/ThemeProvider";

import { memberStatusText, orderGroupMembers } from "./member-list";
import { groupStrings } from "./strings";
import type { GroupMembersState } from "./use-group-members";

const AVATAR_SIZE = 40;
const ROW_PADDING = 16;
const ROW_GAP = 14;

// The dot in front of each status line. The words next to it carry the meaning too, so nobody
// has to tell the colours apart.
const DOT_COLOR: Record<DisplayStatus, keyof ThemeColors> = {
  at_uni: "here",
  not_at_uni: "textMuted",
  hidden: "hidden",
  unknown: "unknown",
};

// Who is in the group, on the group's page. The radar only shows who is at uni (#72), so this is
// the one place to see everyone in a group.
export function GroupMembers({ members, error, loadedAt, retry }: GroupMembersState) {
  const s = useStrings(groupStrings);
  const common = useStrings(commonStrings);
  const { colors } = useTheme();
  const { session } = useSession();
  const myId = session?.user.id ?? null;
  // "Tell me when Lena arrives" (#25); no bells in the web version.
  const bells = useArrivalBells(myId);

  const ordered = members === null ? null : orderGroupMembers(members, myId);
  // The member whose Report / Block sheet is open (#173).
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null);

  return (
    <>
      <SectionTitle title={ordered === null ? s.members : s.membersCount(ordered.length)} />
      <Card padded={false}>
        {ordered === null ? (
          <View style={styles.placeholder}>
            {error === null ? (
              <ActivityIndicator color={colors.primary} accessibilityLabel={s.loadingMembers} />
            ) : (
              <>
                <AppText variant="caption" style={styles.center}>
                  {error}
                </AppText>
                <Button title={common.retry} variant="plain" onPress={retry} />
              </>
            )}
          </View>
        ) : (
          // Someone joining or leaving while the page is open fades in or out (#66).
          <AnimatedList>
            {ordered.map((member, index) => (
              <AnimatedListItem key={member.id}>
                {index > 0 && <Divider inset={ROW_PADDING + AVATAR_SIZE + ROW_GAP} />}
                <MemberRow
                  member={member}
                  isMe={member.id === myId}
                  now={loadedAt}
                  bells={bells}
                  onPress={() => setPicked({ id: member.id, name: member.displayName })}
                />
              </AnimatedListItem>
            ))}
            {ordered.length === 1 && (
              <AnimatedListItem key="alone">
                <AppText variant="caption" style={styles.alone}>
                  {s.justYouShare}
                </AppText>
              </AnimatedListItem>
            )}
          </AnimatedList>
        )}
      </Card>
      {ordered !== null && error !== null && (
        <View style={styles.refreshError}>
          <AppText variant="caption" style={styles.flex}>
            {error}
          </AppText>
          <Button title={common.retry} variant="plain" onPress={retry} />
        </View>
      )}
      <PersonSheet person={picked} onClose={() => setPicked(null)} onBlocked={retry} />
    </>
  );
}

type MemberRowProps = { member: Member; isMe: boolean; now: Date; bells: ArrivalBells; onPress: () => void };

function MemberRow({ member, isMe, now, bells, onPress }: MemberRowProps) {
  const s = useStrings(groupStrings);
  const { colors } = useTheme();
  const status = getDisplayStatus(member, now);
  const statusText = memberStatusText(member, now);
  const bell = bells.stateFor(member.id);

  return (
    <View style={styles.row}>
      {/* Read out as one item; the bell next to it stays a button of its own. A tap on someone
          else opens Report / Block (#173). */}
      <Pressable
        style={styles.who}
        accessible
        accessibilityLabel={s.memberLabel(member.displayName, isMe, statusText)}
        accessibilityRole={isMe ? undefined : "button"}
        disabled={isMe}
        onPress={onPress}
      >
        <Avatar userId={member.id} name={member.displayName} size={AVATAR_SIZE} />
        <View style={styles.text}>
          <View style={styles.nameLine}>
            <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
              {member.displayName}
            </AppText>
            {isMe && (
              <View style={[styles.tag, { backgroundColor: colors.surfaceMuted }]}>
                <AppText variant="caption" style={styles.tagText}>
                  {s.you}
                </AppText>
              </View>
            )}
          </View>
          <View style={styles.statusLine}>
            <View style={[styles.dot, { backgroundColor: colors[DOT_COLOR[status]] }]} />
            <AppText variant="caption" tone={status === "at_uni" ? "here" : "muted"} numberOfLines={2} style={styles.flex}>
              {statusText}
            </AppText>
          </View>
        </View>
      </Pressable>
      {bell !== null && (
        <ArrivalBell
          name={member.displayName}
          state={bell}
          isBusy={bells.busyId === member.id}
          onPress={() => bells.press({ id: member.id, name: member.displayName })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: { minHeight: 88, alignItems: "center", justifyContent: "center", padding: 16, gap: 4 },
  center: { textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: ROW_PADDING, paddingVertical: 12 },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: ROW_GAP },
  text: { flex: 1, minHeight: 44, justifyContent: "center", gap: 2 },
  nameLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { flexShrink: 1 },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  tagText: { fontSize: 12, lineHeight: 16, fontWeight: "700" },
  // The dot stays next to the first line when a long building name wraps to a second one.
  statusLine: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  flex: { flex: 1 },
  alone: { paddingHorizontal: ROW_PADDING, paddingBottom: 14 },
  refreshError: { flexDirection: "row", alignItems: "center", marginTop: 8 },
});
