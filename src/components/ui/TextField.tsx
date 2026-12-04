import { StyleSheet, TextInput, type TextInputProps } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

// A text input in the app's colours (placeholder and cursor included, which TextInput leaves
// black by default).
export function TextField({ style, ...rest }: TextInputProps) {
  const { colors } = useTheme();
  return (
    <TextInput
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.primary}
      cursorColor={colors.primary}
      {...rest}
      style={[
        styles.input,
        { color: colors.text, backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
