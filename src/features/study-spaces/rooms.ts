// The learning rooms students can report on (#222), from the AStA's list of learning spaces
// (Dec 2026). Kept in the app rather than the database, so a new or closed room is an app update.
// The ids are what the database stores: lowercase letters, digits and dashes (it checks the
// shape, not the list). Never reuse an id for a different room: old reports would land on it.
// Names and seat counts are in strings.ts, in English and German.

export type StudyRoomId =
  | "a-lounge"
  | "a-multipurpose"
  | "a-aquarien"
  | "b-first-floor"
  | "b-second-floor"
  | "q-group-rooms"
  | "library-reading-rooms"
  | "library-small-group-rooms"
  | "library-large-group-rooms";

// A heading on the screen: a TUHH building (its id in src/constants/campus-buildings.ts, so the
// campus map's numbers can go next to it) or the library.
export type StudyPlace = "A" | "B" | "Q" | "library";

export type StudyRoom = { id: StudyRoomId; place: StudyPlace };

export const STUDY_PLACES: readonly StudyPlace[] = ["A", "B", "Q", "library"];

export const STUDY_ROOMS: readonly StudyRoom[] = [
  { id: "a-lounge", place: "A" },
  { id: "a-multipurpose", place: "A" },
  { id: "a-aquarien", place: "A" },
  { id: "b-first-floor", place: "B" },
  { id: "b-second-floor", place: "B" },
  { id: "q-group-rooms", place: "Q" },
  { id: "library-reading-rooms", place: "library" },
  { id: "library-small-group-rooms", place: "library" },
  { id: "library-large-group-rooms", place: "library" },
];

export function isStudyRoomId(id: string): id is StudyRoomId {
  return STUDY_ROOMS.some((room) => room.id === id);
}
