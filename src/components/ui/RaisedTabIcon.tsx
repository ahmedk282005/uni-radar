import type { SymbolViewProps } from "expo-symbols";
import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { useTheme } from "@/theme/ThemeProvider";

// The circle, and the ring in the tab bar's colour that separates it from the screen behind.
const CIRCLE_SIZE = 52;
const RING_WIDTH = 3;
const OUTER_SIZE = CIRCLE_SIZE + 2 * RING_WIDTH;
// The tab bar gives every icon a slot this tall; the label sits right below it.
const ICON_SLOT_HEIGHT = 28;

// Pass as the tab's `tabBarIconStyle`. The slot keeps its usual height for the layout, so the
// label lines up with the other tabs, while the circle reaches up over the top edge of the bar.
export const raisedTabIconSlotStyle = {
  width: OUTER_SIZE,
  height: OUTER_SIZE,
  marginTop: ICON_SLOT_HEIGHT - OUTER_SIZE,
} as const;

type Props = {
  name: SymbolViewProps["name"];
  focused: boolean;
};

// The main tab as a raised round button in the middle of the tab bar (layout A of the radar
// redesign). It's only the picture: pressing, the label and screen-reader support stay with the
// tab bar, so this tab behaves exactly like the others. Selected = filled; otherwise a soft tint,
// so it still reads as the app's main button.
export function RaisedTabIcon({ name, focused }: Props) {
  const { colors } = useTheme();
  return (
    // The ring has the tab bar's colour (`surface`), so above the bar it looks like a cut-out.
    <View style={[styles.ring, { backgroundColor: colors.surface }]}>
      <View style={[styles.circle, { backgroundColor: focused ? colors.primary : colors.accentSoft }]}>
        <Icon name={name} color={focused ? colors.onPrimary : colors.primary} size={28} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    width: OUTER_SIZE,
    height: OUTER_SIZE,
    borderRadius: OUTER_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
