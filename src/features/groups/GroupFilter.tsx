import { ScrollView, StyleSheet } from "react-native";

import { Chip } from "@/components/ui/Chip";
import type { RadarFilter } from "@/features/presence/radar";

import type { Group } from "./types";

type GroupFilterProps = {
  groups: Group[];
  filter: RadarFilter;
  onChange: (filter: RadarFilter) => void;
  // How many friends are at uni: all together and per group. The numbers stay visible
  // whichever chip is selected, so you see every group's count at a glance.
  allCount: number;
  countByGroup: Map<number, number>;
};

// All · TUHH Lerngruppe 3 · Mathe II 2. Not shown with only one group: a filter with one
// option is clutter.
export function GroupFilter({ groups, filter, onChange, allCount, countByGroup }: GroupFilterProps) {
  if (groups.length < 2) {
    return null;
  }
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroller}
    >
      <Chip label="All" count={allCount} isSelected={filter === "all"} onPress={() => onChange("all")} />
      {groups.map((group) => (
        <Chip
          key={group.id}
          label={group.name}
          count={countByGroup.get(group.id) ?? 0}
          isSelected={filter === group.id}
          onPress={() => onChange(group.id)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Reaches the screen edges so chips scroll out of view instead of being cut at the margin.
  scroller: { marginHorizontal: -20 },
  row: { gap: 8, paddingHorizontal: 20 },
});
