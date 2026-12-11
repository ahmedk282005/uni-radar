import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View, useWindowDimensions, type StyleProp, type ViewStyle } from "react-native";
// Reanimated for friends coming and going (#66); the sweep below still uses React Native's own
// Animated, which is enough for one endless turn.
import Reanimated, {
  FadeIn,
  FadeOut,
  LayoutAnimationConfig,
  ReduceMotion,
  ZoomIn,
  ZoomOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { EmojiAvatar } from "@/features/everyone/EmojiAvatar";
import { haptic } from "@/lib/haptics";
import { useReduceMotion } from "@/lib/reduce-motion";
import { formatTime } from "@/lib/time";
import { useStrings } from "@/lib/i18n/strings";
import { presenceStrings } from "./strings";
import { darkColors } from "@/theme/colors";
import { useTheme } from "@/theme/ThemeProvider";

import { myRadarHint, myRadarLine, type RadarMember } from "./radar";
import { nearestTurn, pointOnRing, radarSlots, type RadarRing } from "./radar-layout";
import { getDisplayStatus, getStatusLabel, visibleFreeUntil, visibleNote } from "./status-display";

type RadarCircleProps = {
  // You, in the middle. Undefined only if your own row couldn't be loaded.
  me: RadarMember | undefined;
  // Friends at uni in the current filter, latest arrival first (the same order as the list).
  friends: RadarMember[];
  // On Everyone (#122): the people at uni you don't know, as avatars, after the friends. Sorted by
  // avatar by the database, never by arrival.
  avatars?: string[];
  // Today's early bird (#284) gets a 🌅 on their face, if it's you or one of your people.
  earlyBirdId?: string | null;
  // "34 people at uni": read out as the screen's heading, shown in words when nobody's there.
  headline: string;
  // The same split for the big number over the circle: "34" over "people at uni right now".
  count: { count: number; label: string } | null;
  now: Date;
  onPressMe: () => void;
  // Something at the circle's bottom-right, outside the outer ring ("I'm here", #300).
  corner?: ReactNode;
  // And at its top-right (the tap counter, which the floats rise towards).
  topCorner?: ReactNode;
};

// Sizes for a 316 pt circle; smaller screens scale everything down together. Bigger faces since
// the "Sonar" look (Dec 11): the radar is the one bold thing on the screen.
const FULL = 316;
const OUTER = 128;
const MIDDLE = 86;
const FACE = 48;
const ME = 80;
const FACE_BORDER = 3;
const STATUS_RING = 4;
const STATUS_GAP = 3;
// The little cup on someone who is free (#221).
const FREE_BADGE = 18;
// The sweep: thin slices sharing one leading edge, so it's strongest at the front and fades
// behind (views can't draw gradients without a new library).
const SWEEP_SLICES = Array.from({ length: 15 }, (_, i) => (i + 1) * 6);
const SWEEP_SECONDS = 4.5;
// Friends arriving and leaving (#66): a face pops up or shrinks away, and the others move along
// the rings to their new places. `ReduceMotion.Never` because useReduceMotion decides (live);
// Reanimated's own check only reads the setting when the app starts.
const FACE_IN = ZoomIn.duration(600).reduceMotion(ReduceMotion.Never);
const FACE_OUT = ZoomOut.duration(400).reduceMotion(ReduceMotion.Never);
const FACE_MOVE = { duration: 700, reduceMotion: ReduceMotion.Never };
const SWEEP_IN = FadeIn.duration(400).reduceMotion(ReduceMotion.Never);
const SWEEP_OUT = FadeOut.duration(400).reduceMotion(ReduceMotion.Never);

// The top of the radar (#74): how many are here in big, then you in the middle, ringed in your
// status colour, friends at uni on the rings around you. Tap your circle to change your status.
// Friends' places only follow the order of arrival (radar-layout.ts): it must never look like a
// map. Drawn on the teal RadarHero ("Sonar", Dec 11): white rings, white-rimmed faces.
export function RadarCircle({ me, friends, avatars = [], earlyBirdId = null, headline, count, now, onPressMe, corner, topCorner }: RadarCircleProps) {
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

  const isLive = friends.length + avatars.length > 0;
  // Stable keys for the avatars, so one that stays doesn't pop out and in again on a refresh:
  // the second 🦊 is "🦊2".
  const avatarKeys = keysForAvatars(avatars);
  const reduceMotion = useReduceMotion();

  const s = useStrings(presenceStrings);
  const status = me === undefined ? null : getDisplayStatus(me, now);
  // The hero is dark in both modes, so your ring takes the dark theme's status colours (mint for
  // at uni), which stand out on teal.
  const statusColor =
    status === null
      ? colors.heroRing
      : { at_uni: darkColors.here, not_at_uni: colors.heroRing, hidden: darkColors.hidden, unknown: darkColors.unknown }[status];
  // Faces get a white rim and a soft shadow, so they lift off the teal.
  const faceLook = { borderColor: colors.onHero, boxShadow: `0 4px 12px ${colors.heroShadow}` };
  const note = me === undefined ? null : visibleNote(me, now);
  const myFreeUntil = me === undefined ? null : visibleFreeUntil(me, now);
  const meLabel =
    me === undefined
      ? ""
      : s.yourStatusLabel(
          status === "hidden" ? s.ghostMode : getStatusLabel(me, now),
          note,
          myFreeUntil === null ? null : formatTime(myFreeUntil),
        );

  return (
    <View style={styles.wrap}>
      {/* The answer first, big: "34" over "people at uni right now" (design "Sonar"). */}
      <View accessible accessibilityRole="header" accessibilityLabel={headline} style={styles.count}>
        {count === null ? (
          <AppText variant="hero" tone="onHero" style={styles.countWords}>
            {headline}
          </AppText>
        ) : (
          <>
            <AppText tone="onHero" style={styles.number}>
              {count.count}
            </AppText>
            <AppText variant="bodyStrong" tone="onHeroMuted" style={styles.countWords}>
              {count.label}
            </AppText>
          </>
        )}
      </View>

      {/* The whole width, so the corners sit at the panel's edges, not the circle's. */}
      <View style={styles.stage}>
        <View style={{ width: size, height: size }}>
          {/* Rings, sweep and friends are decoration: the list below has the friends. */}
          <View style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {/* Who is already here when the radar opens is simply there; only changes animate. */}
            <LayoutAnimationConfig skipEntering>
              {isLive && (
                <Reanimated.View
                  style={StyleSheet.absoluteFill}
                  entering={reduceMotion ? undefined : SWEEP_IN}
                  exiting={reduceMotion ? undefined : SWEEP_OUT}
                >
                  <Sweep center={center} radius={radius.outer} isMoving={!reduceMotion} color={colors.onHero} />
                </Reanimated.View>
              )}
            </LayoutAnimationConfig>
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
                    borderColor: colors.heroRing,
                  },
                ]}
              />
            ))}
            <LayoutAnimationConfig skipEntering>
              {radarSlots(friends.length + avatars.length).map((slot) => {
                const place = { angle: slot.angle, radius: radius[slot.ring], center, size: face + FACE_BORDER * 2 };
                if (slot.kind === "more") {
                  return (
                    <RadarFace key="more" {...place} style={[faceLook, { backgroundColor: colors.onHero }]}>
                      <AppText variant="caption" style={[styles.more, { color: colors.hero }]}>
                        +{slot.count}
                      </AppText>
                    </RadarFace>
                  );
                }
                if (slot.index >= friends.length) {
                  const index = slot.index - friends.length;
                  return (
                    <RadarFace key={avatarKeys[index]} {...place} style={faceLook}>
                      <EmojiAvatar avatar={avatars[index]} size={face} />
                    </RadarFace>
                  );
                }
                const friend = friends[slot.index];
                return (
                  <RadarFace key={friend.id} {...place} style={faceLook}>
                    <Avatar userId={friend.id} name={friend.displayName} size={face} />
                    {visibleFreeUntil(friend, now) !== null && <FreeBadge size={Math.round(FREE_BADGE * scale)} />}
                    {friend.id === earlyBirdId && <EarlyBirdBadge size={Math.round(FREE_BADGE * scale)} />}
                  </RadarFace>
                );
              })}
            </LayoutAnimationConfig>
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
                  backgroundColor: colors.onHero,
                  boxShadow: `0 6px 18px ${colors.heroShadow}`,
                },
                pressed && styles.pressed,
              ]}
            >
              <Avatar userId={me.id} name={me.displayName} size={meSize} />
              {myFreeUntil !== null && <FreeBadge size={Math.round(FREE_BADGE * 1.25 * scale)} />}
              {me.id === earlyBirdId && <EarlyBirdBadge size={Math.round(FREE_BADGE * 1.25 * scale)} />}
            </Pressable>
          )}
        </View>
        {corner !== undefined && (
          <View style={[styles.corner, { height: size + CORNER_DROP }]} pointerEvents="box-none">
            {corner}
          </View>
        )}
        {topCorner !== undefined && (
          <View style={styles.topCorner} pointerEvents="box-none">
            {topCorner}
          </View>
        )}
      </View>

      {me !== undefined && (
        <Pressable onPress={pressMe} accessibilityRole="button" accessibilityLabel={meLabel} hitSlop={8}>
          <AppText variant="caption" tone="onHeroMuted" style={styles.line}>
            {/* No-break spaces: on a narrow screen the hint moves to the next line as a whole. */}
            {`${myRadarLine(me, now)}\u00A0· `}
            <AppText variant="caption" tone="onHero" style={styles.hint}>
              {myRadarHint(me, now).replace(/ /g, "\u00A0")}
            </AppText>
          </AppText>
        </Pressable>
      )}
    </View>
  );
}

// A small cup at the bottom right of a face: this person is free right now (#221). Decoration:
// the row below (and your circle's label) says it in words.
function FreeBadge({ size }: { size: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.freeBadge,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.hero, borderColor: colors.onHero },
      ]}
    >
      <Icon name={{ ios: "cup.and.saucer.fill", android: "coffee" }} size={Math.round(size * 0.6)} color={colors.onHero} />
    </View>
  );
}

// A small 🌅 at the top right of a face: today's early bird (#284). Decoration: the campus card
// says it in words.
function EarlyBirdBadge({ size }: { size: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.earlyBirdBadge,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.onHero, borderColor: colors.onHero },
      ]}
    >
      <Text style={{ fontSize: Math.round(size * 0.62), lineHeight: Math.round(size * 0.8) }}>🌅</Text>
    </View>
  );
}

// "🦊", "🐼", "🦊" → "🦊1", "🐼1", "🦊2".
function keysForAvatars(avatars: string[]): string[] {
  const seen = new Map<string, number>();
  return avatars.map((avatar) => {
    const count = (seen.get(avatar) ?? 0) + 1;
    seen.set(avatar, count);
    return `avatar-${avatar}${count}`;
  });
}

type RadarFaceProps = {
  // Where on the ring, from radarSlots: clockwise from 12 o'clock.
  angle: number;
  radius: number;
  center: number;
  // Outer size, border included.
  size: number;
  style: StyleProp<ViewStyle>;
  children: ReactNode;
};

// One face on the radar. It pops up when the friend arrives and shrinks away when they leave.
// Places depend on how many are here, so when someone comes or goes the others move along the
// rings to their new places, the short way round, instead of jumping there. With Reduce Motion
// on, faces simply appear and disappear in place.
function RadarFace({ angle, radius, center, size, style, children }: RadarFaceProps) {
  const reduceMotion = useReduceMotion();
  // Where the face is drawn right now; moves towards `angle` and `radius` when they change.
  const shownAngle = useSharedValue(angle);
  const shownRadius = useSharedValue(radius);
  // The last angle asked for, so the next move can start the short way round from it. It may be
  // past 360 or below 0 after a few moves (see nearestTurn).
  const lastAngle = useRef(angle);

  useEffect(() => {
    const target = nearestTurn(lastAngle.current, angle);
    lastAngle.current = target;
    shownAngle.set(reduceMotion ? target : withTiming(target, FACE_MOVE));
    shownRadius.set(reduceMotion ? radius : withTiming(radius, FACE_MOVE));
  }, [angle, radius, reduceMotion, shownAngle, shownRadius]);

  // Runs on every frame of a move (on the UI thread on phones), so the face follows the ring.
  const placeStyle = useAnimatedStyle(() => {
    const point = pointOnRing(shownAngle.get(), shownRadius.get());
    return { left: center + point.x - size / 2, top: center + point.y - size / 2 };
  });

  return (
    <Reanimated.View
      entering={reduceMotion ? undefined : FACE_IN}
      exiting={reduceMotion ? undefined : FACE_OUT}
      style={[styles.face, { width: size, height: size, borderRadius: size / 2 }, style, placeStyle]}
    >
      {children}
    </Reanimated.View>
  );
}

// The radar's sweep: turns slowly while someone is here; stands still with Reduce Motion on.
// Also on the radar picture in "What's new" (#87), in turquoise; white on the radar's hero.
export function Sweep({ center, radius, isMoving, color }: { center: number; radius: number; isMoving: boolean; color?: string }) {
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
        <Slice key={sweep} radius={radius} sweep={sweep} color={color ?? colors.accent} />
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

// How far "I'm here" reaches below the circle's box: down in the corner, clear of the faces.
const CORNER_DROP = 10;

const styles = StyleSheet.create({
  wrap: { alignItems: "center" },
  count: { alignItems: "center", marginBottom: 6 },
  number: { fontSize: 52, lineHeight: 56, fontWeight: "800", letterSpacing: -1, fontVariant: ["tabular-nums"] },
  countWords: { textAlign: "center" },
  stage: { alignSelf: "stretch", alignItems: "center" },
  corner: { position: "absolute", top: 0, right: 0, justifyContent: "flex-end" },
  topCorner: { position: "absolute", top: 0, right: 0 },
  abs: { position: "absolute", left: 0, top: 0 },
  ring: { position: "absolute", borderWidth: 1.5 },
  sweep: { position: "absolute" },
  window: { position: "absolute", top: 0, overflow: "hidden" },
  quarter: { position: "absolute", top: 0, opacity: 0.035 },
  face: { position: "absolute", borderWidth: FACE_BORDER, alignItems: "center", justifyContent: "center" },
  more: { fontWeight: "700" },
  earlyBirdBadge: {
    position: "absolute",
    right: -FACE_BORDER - 2,
    top: -FACE_BORDER - 2,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  freeBadge: {
    position: "absolute",
    right: -FACE_BORDER - 2,
    bottom: -FACE_BORDER - 2,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  me: { position: "absolute", borderWidth: STATUS_RING, padding: STATUS_GAP },
  pressed: { opacity: 0.8 },
  line: { marginTop: 14, textAlign: "center" },
  hint: { fontWeight: "700" },
});
