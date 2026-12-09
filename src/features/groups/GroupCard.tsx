import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { getDisplayStatus } from "@/features/presence/status-display";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { groupHereLabel, type GroupSummary } from "./group-summary";
import { shareInvite } from "./share-invite";
import { groupStrings } from "./strings";
import type { Group } from "./types";

type GroupCardProps = {
  group: Group;
  // null while the members are still loading (or couldn't be loaded): the card then shows only
  // the name and invite, so the tab is usable at once.
  summary: GroupSummary | null;
  now: Date;
  onOpen: () => void;
};

const FACE_SIZE = 32;

// One group on the Groups tab: who's in it (faces, friends at uni first), how many are at uni,
// and a one-tap invite. Tapping the card opens the group (members, code, rename, leave).
export function GroupCard({ group, summary, now, onOpen }: GroupCardProps) {
  const s = useStrings(groupStrings);
  const { colors } = useTheme();
  const label = summary === null ? null : groupHereLabel(summary);
  const isAnyoneHere = summary !== null && summary.hereCount > 0;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable
        onPress={() => {
          haptic("tap");
          onOpen();
        }}
        style={({ pressed }) => [styles.top, pressed && { backgroundColor: colors.surfaceMuted }]}
        accessibilityRole="button"
        accessibilityLabel={label === null ? group.name : `${group.name}, ${label}`}
        accessibilityHint={s.cardHint}
      >
        <View style={styles.titleRow}>
          <AppText variant="bodyStrong" style={styles.flex} numberOfLines={1}>
            {group.name}
          </AppText>
          <Icon name={{ ios: "chevron.right", android: "chevron_right" }} size={18} color={colors.textMuted} />
        </View>

        {summary !== null && (
          <View style={styles.facesRow}>
            <View style={styles.faces}>
              {summary.faces.map((member, index) => (
                // The surface-coloured ring makes overlapping faces read as separate people.
                <View
                  key={member.id}
                  style={[
                    styles.face,
                    { borderColor: colors.surface, marginLeft: index === 0 ? 0 : -10, zIndex: summary.faces.length - index },
                  ]}
                >
                  <Avatar
                    userId={member.id}
                    name={member.displayName}
                    size={FACE_SIZE}
                    isHere={getDisplayStatus(member, now) === "at_uni"}
                  />
                </View>
              ))}
              {summary.moreCount > 0 && (
                <View
                  style={[
                    styles.face,
                    styles.more,
                    { borderColor: colors.surface, backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <AppText variant="caption" tone="muted">
                    +{summary.moreCount}
                  </AppText>
                </View>
              )}
            </View>
            <AppText
              variant="caption"
              style={[styles.flex, isAnyoneHere ? { color: colors.here } : null]}
              numberOfLines={2}
            >
              {label}
            </AppText>
          </View>
        )}
      </Pressable>

      <View style={[styles.bottom, { borderTopColor: colors.border }]}>
        <AppText variant="caption" tone="muted" style={styles.flex}>
          {s.inviteCodeValue(group.inviteCode)}
        </AppText>
        <Button
          title={s.inviteFriends}
          variant="plain"
          onPress={() => shareInvite(group)}
          accessibilityLabel={s.inviteFriendsTo(group.name)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  top: { padding: 16, gap: 12 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  flex: { flex: 1 },
  facesRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  faces: { flexDirection: "row", alignItems: "center" },
  face: { borderWidth: 2, borderRadius: FACE_SIZE / 2 + 2 },
  more: {
    width: FACE_SIZE + 4,
    height: FACE_SIZE + 4,
    marginLeft: -10,
    alignItems: "center",
    justifyContent: "center",
  },
  bottom: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 16,
    paddingRight: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
