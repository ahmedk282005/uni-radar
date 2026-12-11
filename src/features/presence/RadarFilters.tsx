import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useStrings } from "@/lib/i18n/strings";

import { RADAR_FILTERS, type RadarFilter } from "./radar";
import { presenceStrings } from "./strings";

type RadarFiltersProps = {
  filter: RadarFilter;
  onChange: (filter: RadarFilter) => void;
};

// The switch at the top of the radar (#126, #300): Everyone · Friends · Groups, from wide to close
// (the owner's pick), always all three so they mean the same for everyone. One row, no numbers in
// it: the headline under the radar says how many, and one group's people are on its group page.
export function RadarFilters({ filter, onChange }: RadarFiltersProps) {
  const s = useStrings(presenceStrings);
  const labels = { everyone: s.everyone, friends: s.friends, groups: s.groups };
  return (
    <SegmentedControl
      options={RADAR_FILTERS.map((value) => ({ value, label: labels[value] }))}
      value={filter}
      onChange={onChange}
      accessibilityLabel={s.filterLabel}
    />
  );
}
