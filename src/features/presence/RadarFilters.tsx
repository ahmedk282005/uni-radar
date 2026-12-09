import type { ReactNode } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { Chip } from "@/components/ui/Chip";
import type { Group } from "@/features/groups/types";
import { useStrings } from "@/lib/i18n/strings";

import { groupFilters, mainFilter, RADAR_FILTERS, type RadarFilter } from "./radar";
import { presenceStrings } from "./strings";

type RadarFiltersProps = {
  groups: Group[];
  filter: RadarFilter;
  onChange: (filter: RadarFilter) => void;
  // How many are at uni for each chip. The numbers stay visible whichever chip is selected, so
  // you see every count at a glance.
  counts: { everyone: number; friends: number; groups: number; byGroup: Map<number, number> };
};

// The chips under the radar (#126): Everyone · Friends · My groups, from wide to close (the
// owner's pick), always all three so they mean the same for everyone. Under "My groups", with two
// or more groups, a second row narrows it to one: All groups · Lerngruppe 2 · Mathe II 1.
export function RadarFilters({ groups, filter, onChange, counts }: RadarFiltersProps) {
  const s = useStrings(presenceStrings);
  const labels = { everyone: s.everyone, friends: s.friends, groups: s.myGroups };
  const selected = mainFilter(filter);
  const subFilters = groupFilters(filter, groups);

  return (
    <View style={styles.wrap}>
      <ChipRow>
        {RADAR_FILTERS.map((option) => (
          <Chip
            key={option}
            label={labels[option]}
            count={counts[option]}
            isSelected={selected === option}
            // Tapping "My groups" again while one group is picked goes back to all of them.
            onPress={() => onChange(option)}
          />
        ))}
      </ChipRow>
      {subFilters.length > 0 && (
        <ChipRow>
          {subFilters.map((option) =>
            typeof option === "number" ? (
              <Chip
                key={option}
                label={groups.find((group) => group.id === option)?.name ?? ""}
                count={counts.byGroup.get(option) ?? 0}
                isSelected={filter === option}
                onPress={() => onChange(option)}
              />
            ) : (
              <Chip
                key="all-groups"
                label={s.allGroups}
                count={counts.groups}
                isSelected={filter === "groups"}
                onPress={() => onChange("groups")}
              />
            ),
          )}
        </ChipRow>
      )}
    </View>
  );
}

// One sideways-scrolling row that reaches the screen edges, so chips scroll out of view instead of
// being cut at the margin.
function ChipRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.scroller}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  scroller: { marginHorizontal: -20 },
  row: { gap: 8, paddingHorizontal: 20 },
});
