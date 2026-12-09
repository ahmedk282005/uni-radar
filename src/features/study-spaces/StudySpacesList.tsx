import { Fragment } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card, Divider } from "@/components/ui/Card";
import { useStrings } from "@/lib/i18n/strings";

import { LevelDot } from "./LevelDot";
import { STUDY_PLACES, STUDY_ROOMS, type StudyPlace, type StudyRoomId } from "./rooms";
import { studySpacesStrings } from "./strings";
import { levelText, reportsLine, roomName, roomSize, type RoomSummary } from "./study-spaces";

type StudySpacesListProps = {
  summaries: ReadonlyMap<StudyRoomId, RoomSummary>;
  // People at uni per building from the campus map (#125); empty while unknown.
  peopleByBuilding: ReadonlyMap<string, number>;
  now: Date;
  onPickRoom: (room: StudyRoomId) => void;
};

// The learning rooms, one card per building (#222): each room's newest answer and how old it is,
// and the building's number from the campus map when someone is there. A component of its own so
// the Campus tab (#217) can show it too.
export function StudySpacesList({ summaries, peopleByBuilding, now, onPickRoom }: StudySpacesListProps) {
  const s = useStrings(studySpacesStrings);

  function placeTitle(place: StudyPlace): string {
    return place === "library" ? s.library : s.building(place);
  }

  return (
    <View style={styles.list}>
      {STUDY_PLACES.map((place) => {
        const rooms = STUDY_ROOMS.filter((room) => room.place === place);
        const people = place === "library" ? 0 : (peopleByBuilding.get(place) ?? 0);
        return (
          <View key={place} style={styles.place}>
            <View style={styles.placeHeader}>
              <AppText variant="label" accessibilityRole="header" style={styles.placeTitle}>
                {placeTitle(place)}
              </AppText>
              {people > 0 && (
                <AppText variant="caption" tone="here">
                  {s.peopleHere(people)}
                </AppText>
              )}
            </View>
            <Card padded={false}>
              {rooms.map((room, index) => {
                const summary = summaries.get(room.id);
                const state = summary === undefined ? s.noReports : levelText(summary.level);
                const line = reportsLine(summary, now);
                return (
                  <Fragment key={room.id}>
                    {index > 0 && <Divider />}
                    <Pressable
                      onPress={() => onPickRoom(room.id)}
                      accessibilityRole="button"
                      accessibilityLabel={s.roomLabel(roomName(room.id), summary === undefined ? state : `${state}, ${line}`)}
                      style={({ pressed }) => [styles.room, pressed && styles.pressed]}
                    >
                      <View style={styles.roomText}>
                        <AppText variant="bodyStrong">{roomName(room.id)}</AppText>
                        <AppText variant="caption">{roomSize(room.id)}</AppText>
                      </View>
                      <View style={styles.state}>
                        <View style={styles.levelRow}>
                          <LevelDot level={summary?.level ?? null} />
                          <AppText variant={summary === undefined ? "caption" : "bodyStrong"}>{state}</AppText>
                        </View>
                        {summary !== undefined && <AppText variant="caption">{line}</AppText>}
                      </View>
                    </Pressable>
                  </Fragment>
                );
              })}
            </Card>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 18 },
  place: { gap: 8 },
  placeHeader: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 8, paddingHorizontal: 4 },
  placeTitle: { flexShrink: 1 },
  room: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 60 },
  pressed: { opacity: 0.6 },
  roomText: { flex: 1, gap: 2 },
  state: { alignItems: "flex-end", gap: 2, maxWidth: "48%" },
  levelRow: { flexDirection: "row", alignItems: "center", gap: 6 },
});
