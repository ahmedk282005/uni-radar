import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { useTheme } from "@/theme/ThemeProvider";

import type { RadarMember } from "./radar";
import { getDisplayStatus, getStatusLabel } from "./status-display";

// Friends who aren't at uni, as small name pills: there, but out of the way.
export function AwayList({ members, now }: { members: RadarMember[]; now: Date }) {
  const { colors } = useTheme();
  if (members.length === 0) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      {members.map((member) => {
        const status = getDisplayStatus(member, now);
        // Only the unusual states get a word; "not at uni" is what this section means.
        const extra = status === "hidden" ? "hidden" : status === "unknown" ? "no signal" : null;
        return (
          <View
            key={member.id}
            style={[styles.pill, { backgroundColor: colors.surfaceMuted }]}
            accessible
            accessibilityLabel={`${member.displayName}, ${getStatusLabel(member, now)}`}
          >
            <Avatar userId={member.id} name={member.displayName} size={26} isMuted />
            <AppText variant="caption" tone="default">
              {member.displayName}
            </AppText>
            {extra !== null && <AppText variant="caption">· {extra}</AppText>}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingLeft: 4,
    paddingRight: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
