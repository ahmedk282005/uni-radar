import { ActivityIndicator, Pressable, StyleSheet, type ViewStyle } from "react-native";

import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";

type ButtonVariant = "primary" | "secondary" | "plain" | "danger";

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  // Shows a spinner instead of the title and ignores taps.
  loading?: boolean;
  style?: ViewStyle;
  accessibilityLabel?: string;
};

// The app's one button. At least 48 pt tall so it's easy to hit with a thumb.
export function Button({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const { colors } = useTheme();
  const look = {
    primary: { background: colors.primary, border: colors.primary, text: colors.onPrimary },
    secondary: { background: colors.surface, border: colors.border, text: colors.text },
    plain: { background: "transparent", border: "transparent", text: colors.primary },
    danger: { background: "transparent", border: "transparent", text: colors.danger },
  }[variant];
  const isInactive = disabled || loading;

  return (
    <Pressable
      onPress={() => {
        haptic("tap");
        onPress();
      }}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isInactive, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look.background, borderColor: look.border },
        variant === "plain" || variant === "danger" ? styles.compact : null,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={look.text} />
      ) : (
        <AppText variant="bodyStrong" style={{ color: look.text }}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  compact: { paddingHorizontal: 8 },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.45 },
});
