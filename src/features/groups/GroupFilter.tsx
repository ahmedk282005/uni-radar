import { ScrollView, StyleSheet } from "react-native";

import { Chip } from "@/components/ui/Chip";
import { radarFilters, type RadarFilter } from "@/features/presence/radar";

import type { Group } from "./types";

type GroupFilterProps = {
  groups: Group[];
  // Whether you have a friend on the radar: then a "Friends" chip comes after "Everyone" (#98).
  hasFriends: boolean;
  filter: RadarFilter;
  onChange: (filter: RadarFilter) => void;
  // How many are at uni: everyone (people you don't know too, #122), your friends, and per
  // group. The numbers stay visible whichever chip is selected, so you see every count at a glance.
  allCount: number;
  friendsCount: number;
  countByGroup: Map<number, number>;
};

// Everyone 31 · Friends 1 · TUHH Lerngruppe 3 · Mathe II 2. Not shown with only one way to narrow it
// down: a filter with one option is clutter.
export function GroupFilter({ groups, hasFriends, filter, onChange, allCount, friendsCount, countByGroup }: GroupFilterProps) {
  const filters = radarFilters(groups, hasFriends);
  if (filters.length === 0) {
    return null;
  }
  const chip = (option: RadarFilter) => {
    if (option === "all") {
      // Everyone at uni, people you don't know included (#122).
      return { label: "Everyone", count: allCount };
    }
    if (option === "friends") {
      return { label: "Friends", count: friendsCount };
    }
    return { label: groups.find((group) => group.id === option)?.name ?? "", count: countByGroup.get(option) ?? 0 };
  };
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={styles.scroller}
    >
      {filters.map((option) => (
        <Chip
          key={option}
          {...chip(option)}
          isSelected={filter === option}
          onPress={() => onChange(option)}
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
