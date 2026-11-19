import type { LocationRegion } from "expo-location";

// The phone hands these identifiers back with every geofence event, which is how the
// app tells the two campus circles apart.
export const INNER_CIRCLE_ID = "campus-inner";
export const OUTER_CIRCLE_ID = "campus-outer";

// The middle of the main TUHH campus, next to the Mensa. The university buildings on
// Harburger Schloßstraße, about 1 km east, are deliberately not covered.
const CAMPUS_CENTER = { latitude: 53.4613, longitude: 9.9692 };

// The farthest main campus building (M) is 258 m from the center. Every building has to
// be inside the inner circle: someone who only reaches the ring never counts as arrived.
const INNER_RADIUS_M = 300;
const OUTER_RADIUS_M = 450;

// Both circles report entering and leaving, although statusFromGeofenceEvent only acts on one
// event of each. When the outer circle only reported leaving, Android never reported it on
// the campus tests, as if it hadn't noticed the person enter in the first place.
export const CAMPUS_CIRCLES: LocationRegion[] = [
  {
    identifier: INNER_CIRCLE_ID,
    ...CAMPUS_CENTER,
    radius: INNER_RADIUS_M,
    notifyOnEnter: true,
    notifyOnExit: true,
  },
  {
    identifier: OUTER_CIRCLE_ID,
    ...CAMPUS_CENTER,
    radius: OUTER_RADIUS_M,
    notifyOnEnter: true,
    notifyOnExit: true,
  },
];
