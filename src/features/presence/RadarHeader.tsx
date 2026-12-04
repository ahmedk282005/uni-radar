import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/theme/ThemeProvider";

type RadarHeaderProps = {
  headline: string;
  subline: string;
  // The dot pulses while someone is at uni, and rests grey when nobody is.
  isLive: boolean;
};

// The answer first: "3 friends at uni", big, with a calm pulse that says "this is live".
export function RadarHeader({ headline, subline, isLive }: RadarHeaderProps) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isLive || reduceMotion) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 2400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [isLive, reduceMotion, pulse]);

  const dotColor = isLive ? colors.here : colors.border;

  return (
    <View style={styles.row}>
      <View style={styles.dotBox} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {isLive && !reduceMotion && (
          <Animated.View
            style={[
              styles.ring,
              {
                backgroundColor: colors.here,
                opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
                transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.6] }) }],
              },
            ]}
          />
        )}
        <View style={[styles.dot, { backgroundColor: dotColor, borderColor: colors.background }]} />
      </View>
      <View style={styles.text}>
        <AppText variant="hero" accessibilityRole="header">
          {headline}
        </AppText>
        <AppText variant="caption" style={styles.subline}>
          {subline}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 16 },
  dotBox: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute", width: 52, height: 52, borderRadius: 26 },
  dot: { width: 26, height: 26, borderRadius: 13, borderWidth: 4 },
  text: { flex: 1 },
  subline: { marginTop: 2 },
});
