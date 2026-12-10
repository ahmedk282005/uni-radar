import { useEffect, useMemo, useState } from "react";
import { Image, Pressable, StyleSheet, View, type LayoutChangeEvent } from "react-native";
import { GestureDetector, usePanGesture, usePinchGesture, useSimultaneousGestures, useTapGesture } from "react-native-gesture-handler";
import Reanimated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { AppText } from "@/components/ui/AppText";
import { CAMPUS_BUILDINGS, UNNAMED_ANNEX } from "@/constants/campus-buildings";
import { shortBuildingName } from "@/features/presence/status-display";
import { haptic } from "@/lib/haptics";
import { useReduceMotion } from "@/lib/reduce-motion";
import { strings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { glowStrength, peopleText } from "./campus-counts";
import { campusBounds, labelPoint, pictureBox, type MapBox, type MapPoint } from "./map-geometry";
import { ANNEX_PICTURE, BUILDING_PICTURES } from "./map-pictures";
import { doubleTapView, fitView, moveBy, zoomAt, type MapView, type Size } from "./map-view";
import { campusMapStrings } from "./strings";

type CampusMapProps = {
  // Building id → people in it right now (only buildings with someone).
  byBuilding: ReadonlyMap<string, number>;
  selected: string | null;
  onSelect: (buildingId: string | null) => void;
};

// Worked out once: the outlines never change while the app runs.
const BOUNDS = campusBounds();
const SHAPES = CAMPUS_BUILDINGS.map((building) => ({
  id: building.id,
  name: shortBuildingName(building.id),
  box: pictureBox(building.outline),
  label: labelPoint(building.outline),
}));
const ANNEX_BOX = pictureBox(UNNAMED_ANNEX);

const ZOOM_BACK = { duration: 300 };

// The TUHH campus (#125), drawn from the OpenStreetMap outlines in the app, north up, in the
// app's colours: every building as its real shape, the busy ones in the "here" colour with their
// number on them. No dots for single people: on a map a dot reads as someone's position. Pinch to
// zoom, drag to move, double tap to zoom in or back out; tap a building for its name and number.
export function CampusMap({ byBuilding, selected, onSelect }: CampusMapProps) {
  const { colors } = useTheme();
  const [viewport, setViewport] = useState<Size | null>(null);

  // Points per metre at which the whole campus fits the viewport.
  const fit = viewport === null ? 1 : Math.min(viewport.width / BOUNDS.width, viewport.height / BOUNDS.height);
  const content = useMemo(() => ({ width: BOUNDS.width * fit, height: BOUNDS.height * fit }), [fit]);

  const view = useSharedValue<MapView>({ scale: 1, x: 0, y: 0 });

  function handleLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    const next = { width, height };
    const nextFit = Math.min(width / BOUNDS.width, height / BOUNDS.height);
    view.set(fitView({ width: BOUNDS.width * nextFit, height: BOUNDS.height * nextFit }, next));
    setViewport(next);
  }

  const room = viewport ?? { width: 1, height: 1 };
  const pinch = usePinchGesture({
    onUpdate: (event) => {
      "worklet";
      view.set(zoomAt(view.get(), { x: event.focalX, y: event.focalY }, event.scaleChange, content, room));
    },
  });
  const pan = usePanGesture({
    onUpdate: (event) => {
      "worklet";
      view.set(moveBy(view.get(), event.changeX, event.changeY, content, room));
    },
  });
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (event) => {
      "worklet";
      const next = doubleTapView(view.get(), { x: event.x, y: event.y }, content, room);
      view.set(withTiming(next, ZOOM_BACK));
    },
  });
  const gestures = useSimultaneousGestures(pinch, pan, doubleTap);

  // The buildings move and grow with the map; their labels move with it but keep their size.
  const mapStyle = useAnimatedStyle(() => {
    const { scale, x, y } = view.get();
    return { transform: [{ translateX: x }, { translateY: y }, { scale }] };
  });

  const busiest = Math.max(0, ...byBuilding.values());

  const toPoints = (box: MapBox) => ({
    left: (box.x - BOUNDS.x) * fit,
    top: (box.y - BOUNDS.y) * fit,
    width: box.width * fit,
    height: box.height * fit,
  });

  return (
    <GestureDetector gesture={gestures}>
      <View style={styles.viewport} onLayout={handleLayout}>
        {viewport !== null && (
          <>
            <Reanimated.View style={[styles.layer, { width: content.width, height: content.height }, mapStyle]}>
              {/* Tapping the ground (not a building) closes a building's card. */}
              <Pressable style={StyleSheet.absoluteFill} onPress={() => onSelect(null)} accessible={false} />
              <Image source={ANNEX_PICTURE} style={[styles.abs, toPoints(ANNEX_BOX)]} tintColor={colors.radarRing} />
              {/* Busy buildings glow (#286), the busiest strongest, under the buildings themselves. */}
              {SHAPES.map((shape, index) => {
                const strength = glowStrength(byBuilding.get(shape.id) ?? 0, busiest);
                return strength === 0 ? null : (
                  <BuildingGlow key={`glow-${shape.id}`} shape={shape.id} box={toPoints(shape.box)} strength={strength} phase={index} />
                );
              })}
              {SHAPES.map((shape) => {
                const count = byBuilding.get(shape.id) ?? 0;
                const isSelected = selected === shape.id;
                return (
                  <Image
                    key={shape.id}
                    source={BUILDING_PICTURES[shape.id]}
                    style={[styles.abs, toPoints(shape.box), count > 0 && !isSelected && styles.busy]}
                    tintColor={isSelected ? colors.accent : count > 0 ? colors.here : colors.radarRing}
                  />
                );
              })}
            </Reanimated.View>
            {SHAPES.map((shape) => (
              <BuildingLabel
                key={shape.id}
                at={{ x: (shape.label.x - BOUNDS.x) * fit, y: (shape.label.y - BOUNDS.y) * fit }}
                view={view}
                letter={shape.id}
                name={shape.name}
                count={byBuilding.get(shape.id) ?? 0}
                isSelected={selected === shape.id}
                onPress={() => {
                  haptic("tap");
                  onSelect(selected === shape.id ? null : shape.id);
                }}
              />
            ))}
          </>
        )}
      </View>
    </GestureDetector>
  );
}

// A soft, slowly breathing halo in the "here" colour behind a busy building (#286): the building's
// own shape, a little larger and see-through. With "less motion" it stays still.
function BuildingGlow({
  shape,
  box,
  strength,
  phase,
}: {
  shape: string;
  box: { left: number; top: number; width: number; height: number };
  strength: number;
  phase: number;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const breath = useSharedValue(0.5);

  useEffect(() => {
    if (reduceMotion) {
      breath.set(0.5);
      return;
    }
    // Buildings start at different moments, so the campus shimmers instead of blinking together.
    breath.set(
      withDelay(
        (phase * 170) % 1400,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
            withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
        ),
      ),
    );
  }, [breath, phase, reduceMotion]);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: strength * (0.25 + 0.3 * breath.get()),
    transform: [{ scale: 1.12 + 0.1 * strength * breath.get() }],
  }));

  return (
    <Reanimated.Image
      source={BUILDING_PICTURES[shape]}
      style={[styles.abs, box, glowStyle]}
      tintColor={colors.here}
    />
  );
}

type BuildingLabelProps = {
  // Where on the fitted map, in points.
  at: MapPoint;
  view: SharedValue<MapView>;
  letter: string;
  name: string;
  count: number;
  isSelected: boolean;
  onPress: () => void;
};

// Size of a label's touch area; the visible part is smaller.
const LABEL = 44;
// A number bubble on the still picture (CampusMapPicture): as wide as it's tall (one digit).
const PICTURE_BUBBLE = 30;

// A building's letter, with its number in a bubble when someone is there. Follows the map as it
// moves and zooms, but stays the same size so it's always readable.
function BuildingLabel({ at, view, letter, name, count, isSelected, onPress }: BuildingLabelProps) {
  const { colors } = useTheme();
  const placeStyle = useAnimatedStyle(() => {
    const { scale, x, y } = view.get();
    return { transform: [{ translateX: x + scale * at.x - LABEL / 2 }, { translateY: y + scale * at.y - LABEL / 2 }] };
  });

  return (
    <Reanimated.View style={[styles.label, placeStyle]} pointerEvents="box-none">
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={strings(campusMapStrings).buildingPeople(name, peopleText(count))}
        style={styles.labelTouch}
      >
        {count > 0 ? (
          <View style={[styles.bubble, { backgroundColor: colors.here, borderColor: colors.surface }]}>
            <AppText variant="bodyStrong" style={[styles.bubbleText, { color: colors.surface }]}>
              {count}
            </AppText>
          </View>
        ) : (
          <AppText variant="caption" tone={isSelected ? "default" : "muted"} style={styles.letter}>
            {letter}
          </AppText>
        )}
      </Pressable>
    </Reanimated.View>
  );
}

const styles = StyleSheet.create({
  viewport: { flex: 1, overflow: "hidden" },
  // Zoomed around its top left corner, which the maths in map-view.ts assumes.
  layer: { position: "absolute", left: 0, top: 0, transformOrigin: "left top" },
  abs: { position: "absolute" },
  // The "here" colour, softened so the number on top stands out.
  busy: { opacity: 0.45 },
  label: { position: "absolute", left: 0, top: 0, width: LABEL, height: LABEL },
  labelTouch: { width: LABEL, height: LABEL, alignItems: "center", justifyContent: "center" },
  bubble: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 7,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  bubbleText: { fontSize: 15, lineHeight: 20 },
  letter: { fontWeight: "700" },
  picture: { overflow: "hidden", borderRadius: 24 },
  pictureBubble: { position: "absolute", width: PICTURE_BUBBLE },
});

type CampusMapPictureProps = {
  width: number;
  height: number;
  byBuilding: ReadonlyMap<string, number>;
};

// The same map as a still picture, for the "What's new" card: no gestures, no letters, just the
// buildings and the busy ones' numbers, zoomed in on the busy ones (the whole campus is tall and
// thin, too small to read on a card).
export function CampusMapPicture({ width, height, byBuilding }: CampusMapPictureProps) {
  const { colors } = useTheme();
  const busy = SHAPES.filter((shape) => byBuilding.has(shape.id));
  const focus =
    busy.length === 0
      ? { x: BOUNDS.x + BOUNDS.width / 2, y: BOUNDS.y + BOUNDS.height / 2 }
      : {
          x: busy.reduce((sum, shape) => sum + shape.label.x, 0) / busy.length,
          y: busy.reduce((sum, shape) => sum + shape.label.y, 0) / busy.length,
        };
  // About 150 m of campus across the card.
  const scale = width / 150;
  const place = (box: MapBox) => ({
    left: (box.x - focus.x) * scale + width / 2,
    top: (box.y - focus.y) * scale + height / 2,
    width: box.width * scale,
    height: box.height * scale,
  });

  return (
    <View style={[styles.picture, { width, height }]}>
      <Image source={ANNEX_PICTURE} style={[styles.abs, place(ANNEX_BOX)]} tintColor={colors.radarRing} />
      {SHAPES.map((shape) => (
        <Image
          key={shape.id}
          source={BUILDING_PICTURES[shape.id]}
          style={[styles.abs, place(shape.box), byBuilding.has(shape.id) && styles.busy]}
          tintColor={byBuilding.has(shape.id) ? colors.here : colors.radarRing}
        />
      ))}
      {busy.map((shape) => (
        <View
          key={shape.id}
          style={[
            styles.bubble,
            styles.pictureBubble,
            {
              left: (shape.label.x - focus.x) * scale + width / 2 - PICTURE_BUBBLE / 2,
              top: (shape.label.y - focus.y) * scale + height / 2 - PICTURE_BUBBLE / 2,
              backgroundColor: colors.here,
              borderColor: colors.surface,
            },
          ]}
        >
          <AppText variant="bodyStrong" style={[styles.bubbleText, { color: colors.surface }]}>
            {byBuilding.get(shape.id)}
          </AppText>
        </View>
      ))}
    </View>
  );
}
