import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { formatDayTime } from "@/lib/time";
import { useTheme } from "@/theme/ThemeProvider";

import type { RadarMember } from "./radar";
import { nearBuilding, visibleNote } from "./status-display";

// Arrivals this recent get a "just arrived" tag: the radar should feel alive.
const JUST_ARRIVED_MS = 15 * 60 * 1000;

type FriendRowProps = {
  member: RadarMember;
  now: Date;
  // "Mathe II", shown only in the "All" view where it isn't obvious.
  groupNames: string | null;
};

// A friend who is at uni: who, since when, from which group, and their note.
export function FriendRow({ member, now, groupNames }: FriendRowProps) {
  const { colors } = useTheme();
  const note = visibleNote(member, now);
  const justArrived = now.getTime() - member.since.getTime() < JUST_ARRIVED_MS;
  const details = [
    `since ${formatDayTime(member.since, now)}`,
    member.building === null ? null : nearBuilding(member.building),
    groupNames,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`${member.displayName}, at uni ${details}${note ? `. Note: ${note}` : ""}`}
    >
      <Avatar userId={member.id} name={member.displayName} isHere />
      <View style={styles.text}>
        <View style={styles.nameLine}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.name}>
            {member.displayName}
          </AppText>
          {justArrived && (
            <View style={[styles.tag, { backgroundColor: colors.hereSoft }]}>
              <AppText variant="caption" tone="here" style={styles.tagText}>
                just arrived
              </AppText>
            </View>
          )}
        </View>
        <AppText variant="caption" numberOfLines={1}>
          {details}
        </AppText>
        {note !== null && (
          <View style={[styles.note, { backgroundColor: colors.surfaceMuted }]}>
            <AppText variant="caption" tone="default" numberOfLines={2}>
              {note}
            </AppText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-start", gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  text: { flex: 1, minHeight: 44, justifyContent: "center" },
  nameLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { flexShrink: 1 },
  tag: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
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
