import { StyleSheet, Text, View } from "react-native";

import { avatarColor, initials } from "@/theme/avatar";
import { useTheme } from "@/theme/ThemeProvider";

type AvatarProps = {
  userId: string;
  name: string;
  size?: number;
  // A dot in the corner for people at uni.
  isHere?: boolean;
  // Greyed out for people who aren't at uni, so the eye lands on the ones who are.
  isMuted?: boolean;
};

// Initials on a colour that stays the same for each person. Decorative: the name next to it
// carries the meaning for screen readers.
export function Avatar({ userId, name, size = 44, isHere = false, isMuted = false }: AvatarProps) {
  const { colors } = useTheme();
  const dot = Math.max(10, Math.round(size * 0.3));

  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View
        style={[
          styles.circle,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            // Muted avatars sit on surfaceMuted pills, so they use the border colour to stand out.
            backgroundColor: isMuted ? colors.border : avatarColor(userId),
          },
        ]}
      >
        <Text
          style={[
            styles.initials,
            { fontSize: Math.max(11, Math.round(size * 0.4)), color: isMuted ? colors.textMuted : "#FFFFFF" },
          ]}
        >
          {initials(name)}
        </Text>
      </View>
      {isHere && (
        <View
          style={[
            styles.dot,
            {
              width: dot,
              height: dot,
              borderRadius: dot / 2,
              backgroundColor: colors.here,
              borderColor: colors.surface,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: "center", justifyContent: "center" },
  initials: { fontWeight: "700" },
  dot: { position: "absolute", right: -1, bottom: -1, borderWidth: 2.5 },
});
