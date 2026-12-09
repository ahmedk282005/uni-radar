import { useState, type ComponentProps } from "react";
import { Pressable, StyleSheet } from "react-native";

import { Icon } from "@/components/Icon";
import { TextField } from "@/components/ui/TextField";
import { authStrings } from "@/features/auth/strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, "secureTextEntry" | "trailing">;

// A password input with an eye button that shows or hides what you typed, so a typo on a
// phone keyboard is easy to spot. Hidden by default, like every password field people know.
export function PasswordField(props: PasswordFieldProps) {
  const { colors } = useTheme();
  const s = useStrings(authStrings);
  const [isVisible, setIsVisible] = useState(false);
  return (
    <TextField
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      secureTextEntry={!isVisible}
      trailing={
        <Pressable
          onPress={() => setIsVisible((visible) => !visible)}
          accessibilityRole="button"
          accessibilityLabel={isVisible ? s.hidePassword : s.showPassword}
          hitSlop={4}
          style={({ pressed }) => [styles.eye, pressed && styles.pressed]}
        >
          <Icon
            name={
              isVisible
                ? { ios: "eye.slash", android: "visibility_off" }
                : { ios: "eye", android: "visibility" }
            }
            size={22}
            color={colors.textMuted}
          />
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  // 44 × 44: a comfortable thumb target inside the 48 pt tall field.
  eye: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pressed: { opacity: 0.5 },
});
