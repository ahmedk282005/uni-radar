import type { ReactNode } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/theme/ThemeProvider";

// The top of the radar as one teal panel (#300, design "Sonar", the owner's pick on Dec 11): the
// switch, the count and the radar on deep teal that glows turquoise around the radar, edge to edge
// and under the status bar, with rounded bottom corners. Everything below it stays on the plain
// page, so the radar is the one bold thing on the screen.
export function RadarHero({ children, onLayout }: { children: ReactNode; onLayout?: (event: LayoutChangeEvent) => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View
      onLayout={onLayout}
      style={[
        styles.hero,
        {
          paddingTop: insets.top + 12,
          backgroundColor: colors.hero,
          // Built into React Native (no library). The radar's middle sits about two thirds down;
          // phones that can't draw it simply show the plain teal.
          backgroundImage: `radial-gradient(circle 300px at 50% 64%, ${colors.heroGlow} 0%, ${colors.hero} 100%)`,
        },
      ]}
    >
      {/* Pulling down to refresh shows teal above the panel, not a strip of page colour. */}
      <View style={[styles.overscroll, { backgroundColor: colors.hero }]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  // Undoes the page's 20 pt side margins so the panel runs edge to edge.
  hero: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    gap: 14,
  },
  overscroll: { position: "absolute", left: 0, right: 0, top: -1000, height: 1000 },
});
