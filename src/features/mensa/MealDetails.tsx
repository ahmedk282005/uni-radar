import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { smallPrint } from "./menu";
import { mensaStrings } from "./strings";
import type { Meal } from "./types";

// A dish's allergens, additives and codes, folded away until tapped: on most dishes they're
// longer than the dish itself, and the menu should read at a glance. Nothing when there are none.
export function MealDetails({ meal }: { meal: Meal }) {
  const { colors } = useTheme();
  const s = useStrings(mensaStrings);
  const [isOpen, setIsOpen] = useState(false);
  const details = smallPrint(meal);
  if (details === null) {
    return null;
  }
  return (
    <View>
      <Pressable
        onPress={() => {
          haptic("tap");
          setIsOpen((open) => !open);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
      >
        <AppText variant="caption" tone="primary" style={styles.toggleText}>
          {s.allergensAndLabels}
        </AppText>
        <Icon
          name={isOpen ? { ios: "chevron.up", android: "expand_less" } : { ios: "chevron.down", android: "expand_more" }}
          size={16}
          color={colors.primary}
        />
      </Pressable>
      {isOpen && (
        <View style={styles.details}>
          <AppText variant="caption">{details}</AppText>
          {/* Here rather than under the whole menu (#117): it matters when someone looks up an
              allergen. */}
          <AppText variant="caption">{s.checkAtCounter}</AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // A small link, but a full 44 pt touch target.
  toggle: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: 44, alignSelf: "flex-start" },
  pressed: { opacity: 0.7 },
  toggleText: { fontWeight: "700" },
  details: { marginBottom: 12, gap: 6 },
});
