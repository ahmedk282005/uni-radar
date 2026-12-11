import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Sheet } from "@/components/ui/Sheet";
import type { Group } from "@/features/groups/types";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { presenceStrings } from "./strings";

type GroupPickerProps = {
  groups: Group[];
  // The picked group, or null for all of them.
  groupId: number | null;
  onPick: (groupId: number | null) => void;
};

// "All groups ▾" under the switch while it's on Groups, with two or more groups (owner, Dec 11:
// "the groups one cannot filter certain groups, so that defeats the idea behind it"). One small
// button that opens a list, like the calendars' "All ▾" on the Campus tab, never a row of chips
// (#300 found those crowded). White on the radar's teal panel.
export function GroupPicker({ groups, groupId, onPick }: GroupPickerProps) {
  const { colors } = useTheme();
  const s = useStrings(presenceStrings);
  const [isOpen, setIsOpen] = useState(false);
  const shown = groups.find((group) => group.id === groupId)?.name ?? s.allGroups;
  const choices: { id: number | null; label: string }[] = [
    { id: null, label: s.allGroups },
    ...groups.map((group) => ({ id: group.id, label: group.name })),
  ];

  return (
    <>
      <Pressable
        onPress={() => {
          haptic("tap");
          setIsOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={s.groupPicker(shown)}
        style={({ pressed }) => [styles.picker, pressed && styles.pressed]}
      >
        <View style={[styles.pill, { backgroundColor: colors.heroTrack }]}>
          <AppText variant="caption" tone="onHero" style={styles.text} numberOfLines={1}>
            {shown}
          </AppText>
          <Icon name={{ ios: "chevron.down", android: "keyboard_arrow_down" }} size={16} color={colors.onHero} />
        </View>
      </Pressable>
      <Sheet isOpen={isOpen} onClose={() => setIsOpen(false)} title={s.showOnRadar}>
        <View style={styles.options}>
          {choices.map((choice) => (
            <Pressable
              key={choice.id ?? "all"}
              onPress={() => {
                haptic("tap");
                onPick(choice.id);
                setIsOpen(false);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: groupId === choice.id }}
              style={({ pressed }) => [styles.option, pressed && styles.pressed]}
            >
              <AppText variant="body" style={styles.optionText} numberOfLines={1}>
                {choice.label}
              </AppText>
              {groupId === choice.id && <Icon name={{ ios: "checkmark", android: "check" }} size={20} color={colors.primary} />}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  // 44 pt to touch around a smaller pill.
  picker: { minHeight: 44, alignSelf: "center", justifyContent: "center", marginVertical: -6 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    maxWidth: 260,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  text: { fontWeight: "700", flexShrink: 1 },
  pressed: { opacity: 0.7 },
  options: { gap: 4 },
  option: { flexDirection: "row", alignItems: "center", minHeight: 48, paddingHorizontal: 4 },
  optionText: { flex: 1 },
});
