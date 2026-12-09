import { View } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

import type { SpaceLevel } from "./study-spaces";

type LevelDotProps = { level: SpaceLevel | null; size?: number };

// A coloured dot next to "Lots of space / A few seats / Full", like a traffic light: green,
// amber, red; grey when nobody reported. Decoration only: the words next to it say the same.
export function LevelDot({ level, size = 10 }: LevelDotProps) {
  const { colors } = useTheme();
  const color =
    level === "lots" ? colors.here : level === "few" ? colors.unknown : level === "full" ? colors.danger : colors.border;
  return (
    <View
      importantForAccessibility="no"
      accessibilityElementsHidden
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }}
    />
  );
}
