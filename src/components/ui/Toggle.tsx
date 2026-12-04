import { Switch, type SwitchProps } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

// The system switch in the app's colours.
export function Toggle(props: Omit<SwitchProps, "trackColor" | "thumbColor" | "ios_backgroundColor">) {
  const { colors } = useTheme();
  return (
    <Switch
      {...props}
      trackColor={{ false: colors.controlOff, true: colors.primary }}
      thumbColor={props.value ? colors.onPrimary : colors.controlOffThumb}
      ios_backgroundColor={colors.controlOff}
    />
  );
}
