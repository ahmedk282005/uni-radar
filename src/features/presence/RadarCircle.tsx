import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

import { myRadarHint, myRadarLine, type RadarMember } from "./radar";
import { pointOnRing, radarSlots, type RadarRing } from "./radar-layout";
import { getDisplayStatus, getStatusLabel, visibleNote } from "./status-display";

type RadarCircleProps = {
  // You, in the middle. Undefined only if your own row couldn't be loaded.
  me: RadarMember | undefined;
  // Friends at uni in the current filter, latest arrival first (the same order as the list).
  friends: RadarMember[];
  // "3 friends at uni", under the circle.
  headline: string;
  now: Date;
  onPressMe: () => void;
};

// Sizes for a 280 pt circle; smaller screens scale everything down together.
const FULL = 280;
const OUTER = 114;
const MIDDLE = 77;
const FACE = 40;
const ME = 72;
const FACE_BORDER = 3;
const STATUS_RING = 4;
const STATUS_GAP = 3;
// The sweep: thin slices sharing one leading edge, so it's strongest at the front and fades
// behind (views can't draw gradients without a new library).
const SWEEP_SLICES = Array.from({ length: 15 }, (_, i) => (i + 1) * 6);
const SWEEP_SECONDS = 4.5;

// The top of the radar (#74): you in the middle, ringed in your status colour, friends at uni
// on the rings around you. Tap your circle to change your status. Friends' places only follow
// the order of arrival (radar-layout.ts): it must never look like a map.
export function RadarCircle({ me, friends, headline, now, onPressMe }: RadarCircleProps) {
  function pressMe() {
    haptic("tap");
    onPressMe();
  }
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  // 20 pt page margins on each side; never bigger than the design size (the web column is wider).
  const scale = Math.min(1, (width - 40) / FULL);
  const size = FULL * scale;
  const center = size / 2;
  const radius: Record<RadarRing, number> = { outer: OUTER * scale, middle: MIDDLE * scale };
  const face = Math.round(FACE * scale);
  const meSize = Math.round(ME * scale);

  const isLive = friends.length > 0;
  const reduceMotion = useReduceMotion();

  const status = me === undefined ? null : getDisplayStatus(me, now);
  const statusColor =
    status === null
      ? colors.border
      : { at_uni: colors.here, not_at_uni: colors.controlOff, hidden: colors.hidden, unknown: colors.unknown }[status];
  const note = me === undefined ? null : visibleNote(me, now);
  const meLabel =
    me === undefined
      ? ""
      : `Your status: ${status === "hidden" ? "ghost mode" : getStatusLabel(me, now)}${note !== null ? `, note “${note}”` : ""}. Change`;

  return (
    <View style={styles.wrap}>
      <View style={{ width: size, height: size }}>
        {/* Rings, sweep and friends are decoration: the list below has the friends. */}
        <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {isLive && <Sweep center={center} radius={radius.outer} isMoving={!reduceMotion} />}
          {(["outer", "middle"] as const).map((ring) => (
            <View
              key={ring}
              style={[
                styles.ring,
                {
                  left: center - radius[ring],
                  top: center - radius[ring],
                  width: radius[ring] * 2,
                  height: radius[ring] * 2,
                  borderRadius: radius[ring],
                  borderColor: colors.radarRing,
                },
              ]}
            />
          ))}
          {radarSlots(friends.length).map((slot) => {
            const point = pointOnRing(slot.angle, radius[slot.ring]);
            const outer = face + FACE_BORDER * 2;
            const position = {
              left: center + point.x - outer / 2,
              top: center + point.y - outer / 2,
              width: outer,
              height: outer,
              borderRadius: outer / 2,
              borderColor: colors.background,
            };
            if (slot.kind === "more") {
              return (
                <View key="more" style={[styles.face, position, { backgroundColor: colors.surfaceMuted }]}>
                  <AppText variant="caption" tone="default" style={styles.more}>
                    +{slot.count}
                  </AppText>
                </View>
              );
            }
            const friend = friends[slot.index];
            return (
              <View key={friend.id} style={[styles.face, position]}>
                <Avatar userId={friend.id} name={friend.displayName} size={face} />
              </View>
            );
          })}
        </View>

        {me !== undefined && (
          <Pressable
            onPress={pressMe}
            accessibilityRole="button"
            accessibilityLabel={meLabel}
            style={({ pressed }) => [
              styles.me,
              {
                left: center - meSize / 2 - STATUS_RING - STATUS_GAP,
                top: center - meSize / 2 - STATUS_RING - STATUS_GAP,
                borderRadius: meSize,
                borderColor: statusColor,
                backgroundColor: colors.background,
              },
              pressed && styles.pressed,
            ]}
          >
            <Avatar userId={me.id} name={me.displayName} size={meSize} />
          </Pressable>
        )}
      </View>

      <AppText variant="hero" accessibilityRole="header" style={styles.headline}>
        {headline}
      </AppText>
      {me !== undefined && (
        <Pressable onPress={pressMe} accessibilityRole="button" accessibilityLabel={meLabel} hitSlop={8}>
          <AppText variant="caption" style={styles.line}>
            {/* No-break spaces: on a narrow screen the hint moves to the next line as a whole. */}
            {`${myRadarLine(me, now)}\u00A0· `}
            <AppText variant="caption" tone="primary" style={styles.hint}>
              {myRadarHint(me, now).replace(/ /g, "\u00A0")}
            </AppText>
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

// The radar's sweep: turns slowly while someone is here; stands still with Reduce Motion on.
function Sweep({ center, radius, isMoving }: { center: number; radius: number; isMoving: boolean }) {
  const { colors } = useTheme();
  // State, not a ref: the value is created once and read while rendering.
  const [turn] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!isMoving) {
      turn.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(turn, { toValue: 1, duration: SWEEP_SECONDS * 1000, easing: Easing.linear, useNativeDriver: true }),
    );
    loop.start();
    return () => loop.stop();
  }, [isMoving, turn]);

  // At rest it points top right, like the first friend's place.
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["60deg", "420deg"] });

  return (
    <Animated.View
      style={[
        styles.sweep,
        { left: center - radius, top: center - radius, width: radius * 2, height: radius * 2, transform: [{ rotate }] },
      ]}
    >
      {SWEEP_SLICES.map((sweep) => (
        <Slice key={sweep} radius={radius} sweep={sweep} color={colors.accent} />
      ))}
    </Animated.View>
  );
}

// A slice of the circle ending at 12 o'clock and `sweep` degrees wide (≤ 90). Views can only be
// rounded rectangles, so it's a quarter circle seen through a quarter-sized window: the window
// shows the top-right quarter, and the quarter circle behind it is turned so only `sweep`
// degrees of it are left in view.
function Slice({ radius, sweep, color }: { radius: number; sweep: number; color: string }) {
  const box = { width: radius * 2, height: radius * 2 };
  return (
    <View style={[styles.abs, box, { transform: [{ rotate: "-90deg" }] }]}>
      <View style={[styles.window, { left: radius, width: radius, height: radius }]}>
        <View style={[styles.abs, box, { left: -radius, transform: [{ rotate: `${90 - sweep}deg` }] }]}>
          <View
            style={[
              styles.quarter,
              { left: radius, width: radius, height: radius, borderTopRightRadius: radius, backgroundColor: color },
            ]}
          />
        </View>
      </View>
    </View>
  );
}

// Follows the phone's Reduce Motion setting, also when it changes while the app is open.
function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduceMotion);
    return () => subscription.remove();
  }, []);
  return reduceMotion;
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center" },
  abs: { position: "absolute", left: 0, top: 0 },
  ring: { position: "absolute", borderWidth: 1.5 },
  sweep: { position: "absolute" },
  window: { position: "absolute", top: 0, overflow: "hidden" },
  quarter: { position: "absolute", top: 0, opacity: 0.035 },
  face: { position: "absolute", borderWidth: FACE_BORDER, alignItems: "center", justifyContent: "center" },
  more: { fontWeight: "700" },
  me: { position: "absolute", borderWidth: STATUS_RING, padding: STATUS_GAP },
  pressed: { opacity: 0.8 },
  headline: { marginTop: 12, textAlign: "center" },
  line: { marginTop: 4, textAlign: "center" },
  hint: { fontWeight: "600" },
});
