import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { useStrings } from "@/lib/i18n/strings";
import { formatTime } from "@/lib/time";
import { useTheme } from "@/theme/ThemeProvider";

import type { RadarMember } from "./radar";
import { shortBuildingName, visibleFreeUntil, visibleNote } from "./status-display";
import { presenceStrings } from "./strings";

// Arrivals this recent get a "just arrived" tag: the radar should feel alive.
const JUST_ARRIVED_MS = 15 * 60 * 1000;

type FriendRowProps = {
  member: RadarMember;
  now: Date;
  // Opens "Ping Lena" (#26): a wave or "Coffee?" as one notification.
  onPing: () => void;
};

// A friend who is at uni: who, where if they share it, whether they're free (#221) and their note.
// Nothing more (#127): a glance at the radar should be enough, and since when is on the group page.
// No "At uni" line: the list is headed "At uni now" (#202).
export function FriendRow({ member, now, onPing }: FriendRowProps) {
  const { colors } = useTheme();
  const s = useStrings(presenceStrings);
  const note = visibleNote(member, now);
  const freeUntil = visibleFreeUntil(member, now);
  const freeTill = freeUntil === null ? null : formatTime(freeUntil);
  // One tag at most, so the line still fits a small phone: "free till 13:30" is the one people can
  // act on, so it wins over "just arrived".
  const justArrived = freeTill === null && now.getTime() - member.since.getTime() < JUST_ARRIVED_MS;
  const where = member.building === null ? null : shortBuildingName(member.building);

  return (
    <View style={styles.row}>
      {/* Read out as one item; the ping button next to it stays a button of its own. */}
      <View
        style={styles.who}
        accessible
        accessibilityLabel={s.friendLabel(member.displayName, where, note, freeTill)}
      >
        <Avatar userId={member.id} name={member.displayName} isHere />
        <View style={styles.text}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {member.displayName}
          </AppText>
          {/* The tag sits with the building, not next to the name: beside a long name it was
              squeezed until its text was cut off (#202). Nothing to show means no second line. */}
          {(justArrived || freeTill !== null || where !== null) && (
            <View style={styles.detailLine}>
              {freeTill !== null && (
                <View style={[styles.tag, { backgroundColor: colors.accentSoft }]}>
                  <AppText variant="caption" tone="primary" numberOfLines={1} style={styles.tagText}>
                    {s.freeTill(freeTill)}
                  </AppText>
                </View>
              )}
              {justArrived && (
                <View style={[styles.tag, { backgroundColor: colors.hereSoft }]}>
                  <AppText variant="caption" tone="here" numberOfLines={1} style={styles.tagText}>
                    {s.justArrived}
                  </AppText>
                </View>
              )}
              {where !== null && (
                <AppText variant="caption" numberOfLines={1} style={styles.where}>
                  {where}
                </AppText>
              )}
            </View>
          )}
          {note !== null && (
            <View style={[styles.note, { backgroundColor: colors.surfaceMuted }]}>
              <AppText variant="caption" tone="default" numberOfLines={2}>
                {note}
              </AppText>
            </View>
          )}
        </View>
      </View>
      <Pressable
        onPress={onPing}
        accessibilityRole="button"
        accessibilityLabel={s.ping(member.displayName)}
        hitSlop={4}
        style={({ pressed }) => [styles.ping, { backgroundColor: colors.hereSoft }, pressed && styles.pressed]}
      >
        <Icon name={{ ios: "hand.wave", android: "waving_hand" }} size={20} color={colors.here} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  who: { flex: 1, flexDirection: "row", alignItems: "flex-start", gap: 14 },
  ping: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.6 },
  text: { flex: 1, minHeight: 44, justifyContent: "center" },
  detailLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  // flexShrink 0: the tag keeps its full width, the building gives way if the line is too long.
  tag: { flexShrink: 0, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  where: { flexShrink: 1 },
  tagText: { fontSize: 12, lineHeight: 16, fontWeight: "700" },
  note: {
    alignSelf: "flex-start",
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderTopLeftRadius: 4,
  },
});
