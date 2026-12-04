import type { ReactNode } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";

// A rounded surface that groups related things. `padded={false}` for lists of rows that bring
// their own padding.
export function Card({
  children,
  padded = true,
  style,
}: {
  children: ReactNode;
  padded?: boolean;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: colors.border },
        padded && styles.padded,
        style,
      ]}
    >
      {children}
    </View>
  );
}

// The small caps title above a card, with an optional small action on its right ("+ New plan").
export function SectionTitle({ title, action }: { title: string; action?: ReactNode }) {
  if (action === undefined) {
    return (
      <AppText variant="label" style={styles.sectionTitle} accessibilityRole="header">
        {title}
      </AppText>
    );
  }
  return (
    <View style={styles.sectionRow}>
      <AppText variant="label" style={styles.flex} accessibilityRole="header">
        {title}
      </AppText>
      {action}
    </View>
  );
}

// A hairline between rows inside a card.
export function Divider({ inset = 16 }: { inset?: number }) {
  const { colors } = useTheme();
  return <View style={[styles.divider, { backgroundColor: colors.border, marginLeft: inset }]} />;
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, overflow: "hidden" },
  padded: { padding: 16 },
  sectionTitle: { marginTop: 24, marginBottom: 8, marginHorizontal: 4 },
  // The action is a 44 pt touch target, taller than the title: less margin keeps the title where
  // a plain one sits.
  sectionRow: { flexDirection: "row", alignItems: "center", marginTop: 12, marginLeft: 4 },
  flex: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth },
});
