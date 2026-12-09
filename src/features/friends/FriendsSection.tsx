import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { AnimatedList, AnimatedListItem } from "@/components/ui/AnimatedList";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, Divider, SectionTitle } from "@/components/ui/Card";
import { PillButton } from "@/components/ui/PillButton";
import { useSession } from "@/features/auth/SessionProvider";
import { memberStatusText } from "@/features/groups/member-list";
import { ArrivalBell } from "@/features/notifications/ArrivalBell";
import { useArrivalBells } from "@/features/notifications/use-arrival-bells";
import { getDisplayStatus, type DisplayStatus } from "@/features/presence/status-display";
import { haptic } from "@/lib/haptics";
import type { ThemeColors } from "@/theme/colors";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { AddFriendSheet } from "./AddFriendSheet";
import { FriendRequestCard } from "./FriendRequestCard";
import { FriendSheet, type FriendSheetPerson } from "./FriendSheet";
import { useMyFriends } from "./MyFriendsProvider";
import { useFriendStatuses } from "./use-friend-statuses";

const AVATAR_SIZE = 40;
const ROW_PADDING = 16;
const ROW_GAP = 14;

// Same dots as a group's member list: the words next to them carry the meaning too.
const DOT_COLOR: Record<DisplayStatus, keyof ThemeColors> = {
  at_uni: "here",
  not_at_uni: "textMuted",
  hidden: "hidden",
  unknown: "unknown",
};

export function friendsInfo() {
  const s = strings(friendStrings);
  return { title: s.friends, text: s.friendsInfo };
}

// The Friends part of the Groups tab (#97): requests for you to answer, requests you sent, and
// your friends with their status, updated live. Tapping a row opens remove / take back; the bell
// next to a friend is "Tell me when Lena arrives", like on a group page (#98).
export function FriendsSection() {
  const { colors } = useTheme();
  const s = useStrings(friendStrings);
  const common = useStrings(commonStrings);
  const { session } = useSession();
  const { friends, incoming, outgoing, isLoading, error, reload } = useMyFriends();
  const statuses = useFriendStatuses(friends.map((friend) => friend.id));
  // No bells in the web version (no notifications there yet).
  const bells = useArrivalBells(session?.user.id ?? null, friends.map((friend) => friend.id).join(","));
  const [isAdding, setIsAdding] = useState(false);
  const [selected, setSelected] = useState<FriendSheetPerson | null>(null);
  const hasRows = outgoing.length + friends.length > 0;

  return (
    <>
      <SectionTitle
        title={friends.length > 0 ? s.friendsCount(friends.length) : s.friends}
        info={friendsInfo()}
        action={<PillButton title={s.addAFriend} onPress={() => setIsAdding(true)} />}
      />
      <View style={styles.list}>
        {incoming.map((request) => (
          <FriendRequestCard key={request.personId} request={request} />
        ))}
        {hasRows ? (
          <Card padded={false}>
            {/* A request that's accepted or taken back fades out, a new friend fades in (#66). */}
            <AnimatedList>
              {outgoing.map((request, index) => (
                <AnimatedListItem key={`request-${request.personId}`}>
                  {index > 0 && <Divider inset={ROW_PADDING + AVATAR_SIZE + ROW_GAP} />}
                  <PersonRow
                    id={request.personId}
                    name={request.displayName}
                    line={s.requestSent}
                    status={null}
                    hint={s.opensTakeBack}
                    onPress={() =>
                      setSelected({ kind: "outgoing", id: request.personId, name: request.displayName, sentAt: request.sentAt })
                    }
                  />
                </AnimatedListItem>
              ))}
              {friends.map((friend, index) => {
                const member = statuses.byId.get(friend.id);
                const statusText = member === undefined ? null : memberStatusText(member, statuses.loadedAt);
                const bell = bells.stateFor(friend.id);
                return (
                  <AnimatedListItem key={`friend-${friend.id}`}>
                    {(index > 0 || outgoing.length > 0) && <Divider inset={ROW_PADDING + AVATAR_SIZE + ROW_GAP} />}
                    <PersonRow
                      id={friend.id}
                      name={friend.displayName}
                      line={statusText}
                      status={member === undefined ? null : getDisplayStatus(member, statuses.loadedAt)}
                      hint={s.opensRemove}
                      onPress={() =>
                        setSelected({
                          kind: "friend",
                          id: friend.id,
                          name: friend.displayName,
                          since: friend.since,
                          statusText,
                        })
                      }
                      trailing={
                        bell === null ? undefined : (
                          <ArrivalBell
                            name={friend.displayName}
                            state={bell}
                            isBusy={bells.busyId === friend.id}
                            onPress={() => bells.press({ id: friend.id, name: friend.displayName })}
                          />
                        )
                      }
                    />
                  </AnimatedListItem>
                );
              })}
            </AnimatedList>
          </Card>
        ) : incoming.length === 0 ? (
          <Card>
            {isLoading ? (
              <ActivityIndicator color={colors.primary} accessibilityLabel={s.loadingFriends} />
            ) : (
              <AppText variant="body" tone="muted">
                {s.noFriendsYet}
              </AppText>
            )}
          </Card>
        ) : null}
        {(error !== null || statuses.error !== null) && (
          <View style={styles.error}>
            <AppText variant="caption" style={styles.flex}>
              {error ?? statuses.error}
            </AppText>
            <Button
              title={common.retry}
              variant="plain"
              onPress={() => {
                reload();
                statuses.retry();
              }}
            />
          </View>
        )}
      </View>
      <AddFriendSheet isOpen={isAdding} onClose={() => setIsAdding(false)} />
      <FriendSheet person={selected} onClose={() => setSelected(null)} />
    </>
  );
}

type PersonRowProps = {
  id: string;
  name: string;
  // "At uni since 09:12", "Request sent", or null while the status is loading.
  line: string | null;
  // The dot's colour; null = no dot (a request, or still loading).
  status: DisplayStatus | null;
  // What tapping does, for screen readers.
  hint: string;
  onPress: () => void;
  // A button of its own after the row (the arrival bell), outside the row's tap area.
  trailing?: ReactNode;
};

function PersonRow({ id, name, line, status, hint, onPress, trailing }: PersonRowProps) {
  if (trailing === undefined) {
    return <PersonRowButton id={id} name={name} line={line} status={status} hint={hint} onPress={onPress} />;
  }
  return (
    <View style={styles.withTrailing}>
      <View style={styles.flex}>
        <PersonRowButton id={id} name={name} line={line} status={status} hint={hint} onPress={onPress} />
      </View>
      {trailing}
    </View>
  );
}

function PersonRowButton({ id, name, line, status, hint, onPress }: Omit<PersonRowProps, "trailing">) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={line === null ? name : `${name}, ${line}`}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
    >
      <Avatar userId={id} name={name} size={AVATAR_SIZE} />
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {name}
        </AppText>
        {line !== null && (
          <View style={styles.statusLine}>
            {status !== null && <View style={[styles.dot, { backgroundColor: colors[DOT_COLOR[status]] }]} />}
            <AppText variant="caption" tone={status === "at_uni" ? "here" : "muted"} numberOfLines={2} style={styles.flex}>
              {line}
            </AppText>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: ROW_GAP, paddingHorizontal: ROW_PADDING, paddingVertical: 12 },
  text: { flex: 1, minHeight: 44, justifyContent: "center", gap: 2 },
  statusLine: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
  flex: { flex: 1 },
  error: { flexDirection: "row", alignItems: "center" },
  // The bell sits where the row's right padding would be, like on a group page.
  withTrailing: { flexDirection: "row", alignItems: "center", paddingRight: ROW_PADDING - 4 },
});
