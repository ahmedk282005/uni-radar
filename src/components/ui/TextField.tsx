import type { ReactNode } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/theme/ThemeProvider";

type TextFieldProps = TextInputProps & {
  // Shown above the field. The placeholder disappears once you type, so forms with several
  // fields need a label to stay understandable; it also becomes the screen-reader label.
  label?: string;
  // A small button inside the field on the right, e.g. the password field's eye.
  trailing?: ReactNode;
};

// A text input in the app's colours (placeholder and cursor included, which TextInput leaves
// black by default).
export function TextField({ label, trailing, style, accessibilityLabel, ...rest }: TextFieldProps) {
  const { colors } = useTheme();
  const textInput = (
    <TextInput
      placeholderTextColor={colors.textMuted}
      selectionColor={colors.primary}
      cursorColor={colors.primary}
      accessibilityLabel={accessibilityLabel ?? label}
      {...rest}
      style={[
        styles.input,
        { color: colors.text, backgroundColor: colors.surfaceMuted, borderColor: colors.border },
        // Room on the right so the text never runs under the button.
        trailing !== undefined && styles.inputWithTrailing,
        style,
      ]}
    />
  );
  const input =
    trailing === undefined ? (
      textInput
    ) : (
      <View>
        {textInput}
        <View style={styles.trailing}>{trailing}</View>
      </View>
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

const TRAILING_SIZE = 48;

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
  inputWithTrailing: { paddingRight: TRAILING_SIZE },
  trailing: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    width: TRAILING_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
});
