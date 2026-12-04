import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/theme/ThemeProvider";

type TextFieldProps = TextInputProps & {
  // Shown above the field. The placeholder disappears once you type, so forms with several
  // fields need a label to stay understandable; it also becomes the screen-reader label.
  label?: string;
};

// A text input in the app's colours (placeholder and cursor included, which TextInput leaves
// black by default).
export function TextField({ label, style, accessibilityLabel, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const input = (
    <TextInput
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.primary}
      cursorColor={colors.primary}
      accessibilityLabel={accessibilityLabel ?? label}
      {...rest}
      style={[
        styles.input,
        { color: colors.text, backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        style,
      ]}
    />
  );
  if (label === undefined) {
    return input;
  }
  return (
    <View style={styles.field}>
      {/* Hidden from screen readers: the input already announces the label. */}
      <AppText variant="caption" tone="default" style={styles.label} importantForAccessibility="no" accessibilityElementsHidden>
        {label}
      </AppText>
      {input}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 6 },
  label: { fontWeight: "600" },
  input: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
