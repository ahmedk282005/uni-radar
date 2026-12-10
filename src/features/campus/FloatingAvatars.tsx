import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotion } from "@/lib/reduce-motion";

import { FLOAT_MS, type FloatItem } from "./floats";

// How high a float rises, in points: from the button up past the card's top, over the radar.
const RISE = 220;

// The avatars rising from the "I'm here" button, drawn over the card. Touches go through to the
// card (and the button) underneath. Each float is taken away by useCampusFloats when it's done.
export function FloatingAvatars({ floats }: { floats: FloatItem[] }) {
  return (
    <View pointerEvents="none" style={styles.area} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {floats.map((float) => (
        <FloatingAvatar key={float.key} float={float} />
      ))}
    </View>
  );
}

function FloatingAvatar({ float }: { float: FloatItem }) {
  const reduceMotion = useReduceMotion();
  const progress = useSharedValue(0);

  useEffect(() => {
    // With "less motion" on, the avatar just shows for a moment where it starts, without rising.
    progress.value = withDelay(
      float.delayMs,
      reduceMotion
        ? withSequence(withTiming(0.01, { duration: 0 }), withTiming(0.5, { duration: FLOAT_MS * 0.6 }))
        : withTiming(1, { duration: FLOAT_MS, easing: Easing.out(Easing.quad) }),
    );
  }, [float.delayMs, progress, reduceMotion]);

  const style = useAnimatedStyle(() => {
    const p = progress.value;
    if (reduceMotion) {
      return { opacity: p > 0 && p < 0.5 ? 1 : 0, transform: [{ translateY: -24 }] };
    }
    // Pops in, rises while swaying once, and fades out over the last third.
    const scale = p < 0.12 ? 0.4 + (p / 0.12) * 0.8 : 1.2 - Math.min(0.2, (p - 0.12) * 0.5);
    const opacity = p === 0 ? 0 : p < 0.66 ? 1 : 1 - (p - 0.66) / 0.34;
    return {
      opacity,
      transform: [
        { translateY: -p * RISE },
        { translateX: Math.sin(p * Math.PI * 2) * float.sway },
        { scale },
      ],
    };
  });

  return (
    <Animated.View style={[styles.float, { left: `${float.x * 100}%` }, style]}>
      <Text style={styles.emoji}>{float.avatar}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  // Anchored at the card's bottom edge, where the button is; floats rise from there.
  area: { position: "absolute", left: 0, right: 0, bottom: 0, height: 0, overflow: "visible", zIndex: 2 },
  float: { position: "absolute", bottom: 8, marginLeft: -18, width: 36, alignItems: "center" },
  emoji: { fontSize: 28, lineHeight: 34 },
});
