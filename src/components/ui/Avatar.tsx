import { Image } from "expo-image";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { avatarColor, initials } from "@/theme/avatar";
import { useTheme } from "@/theme/ThemeProvider";

import { useAvatarPhoto } from "./avatar-photo";

type AvatarProps = {
  userId: string;
  name: string;
  size?: number;
  // A dot in the corner for people at uni.
  isHere?: boolean;
  // Greyed out for people who aren't at uni, so the eye lands on the ones who are.
  isMuted?: boolean;
};

// Initials on a colour that stays the same for each person, or their photo (#321) when they
// added one and you may see it. The initials stay underneath: they show while the photo loads,
// and again if it can't be loaded. Decorative: the name next to it carries the meaning for screen
// readers.
export function Avatar({ userId, name, size = 44, isHere = false, isMuted = false }: AvatarProps) {
  const { colors } = useTheme();
  const photo = useAvatarPhoto(userId);
  // The photo that failed to load (offline, removed meanwhile), so a newer one is tried again.
  const [failedKey, setFailedKey] = useState<string | null>(null);
  const showsPhoto = photo !== null && photo.cacheKey !== failedKey;
  const dot = Math.max(10, Math.round(size * 0.3));
  const round = { width: size, height: size, borderRadius: size / 2 };

  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View
        style={[
          styles.circle,
          round,
          // Muted avatars sit on surfaceMuted pills, so they use the border colour to stand out.
          { backgroundColor: isMuted ? colors.border : avatarColor(userId) },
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
        {showsPhoto && (
          <Image
            source={{ uri: photo.uri, headers: photo.headers, cacheKey: photo.cacheKey }}
            cachePolicy="memory-disk"
            contentFit="cover"
            transition={150}
            recyclingKey={userId}
            onError={() => setFailedKey(photo.cacheKey)}
            style={[StyleSheet.absoluteFill, round, isMuted && styles.mutedPhoto]}
          />
        )}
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
  circle: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  initials: { fontWeight: "700" },
  mutedPhoto: { opacity: 0.45 },
  dot: { position: "absolute", right: -1, bottom: -1, borderWidth: 2.5 },
});
