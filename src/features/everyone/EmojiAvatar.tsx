import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

type EmojiAvatarProps = {
  avatar: string;
  size?: number;
};

// Someone you don't know, in Everyone (#122): their animal on a soft circle, the same size as a
// friend's initials (Avatar) so both sit side by side on the radar. Decorative: the text next to
// it says how many people these are.
export function EmojiAvatar({ avatar, size = 44 }: EmojiAvatarProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceMuted }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* Emojis bring their own colours; the font size only sets how big they are. */}
      <Text style={[styles.emoji, { fontSize: Math.round(size * 0.55), lineHeight: Math.round(size * 0.75) }]}>{avatar}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  emoji: { textAlign: "center" },
});
