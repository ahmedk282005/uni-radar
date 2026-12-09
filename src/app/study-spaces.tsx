import { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { useCampusCounts } from "@/features/campus-map/use-campus-counts";
import { ReportSheet } from "@/features/study-spaces/ReportSheet";
import type { StudyRoomId } from "@/features/study-spaces/rooms";
import { studySpacesStrings } from "@/features/study-spaces/strings";
import { studySpacesInfo, summarizeReports } from "@/features/study-spaces/study-spaces";
import { StudySpacesList } from "@/features/study-spaces/StudySpacesList";
import { useStudySpaces } from "@/features/study-spaces/use-study-spaces";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// Study spaces live (#222): how full the learning rooms are right now, from quick anonymous
// reports by students, next to the campus map's number of people per building. Opened from the
// campus map.
export default function StudySpacesScreen() {
  const { colors } = useTheme();
  const s = useStrings(studySpacesStrings);
  const common = useStrings(commonStrings);
  const { reports, error, isRefreshing, now, refresh } = useStudySpaces();
  // The building numbers are a bonus: without them the rooms still show.
  const { counts, refresh: refreshCounts } = useCampusCounts();
  const [pickedRoom, setPickedRoom] = useState<StudyRoomId | null>(null);
  const [isPulling, setIsPulling] = useState(false);

  async function handlePull() {
    setIsPulling(true);
    await Promise.all([refresh(), refreshCounts()]);
    setIsPulling(false);
  }

  if (reports === null) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        {error === null ? (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <AppText variant="caption">{s.loading}</AppText>
          </>
        ) : (
          <>
            <AppText variant="body" tone="danger" style={styles.centerText}>
              {error}
            </AppText>
            <Button title={common.retry} variant="secondary" onPress={refresh} loading={isRefreshing} />
          </>
        )}
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={isPulling} onRefresh={handlePull} tintColor={colors.primary} />}
      >
        <TitleWithInfo title={s.howFull} variant="heading" info={studySpacesInfo()} />
        {error !== null && (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        )}
        <StudySpacesList
          summaries={summarizeReports(reports, now)}
          peopleByBuilding={counts?.byBuilding ?? new Map<string, number>()}
          now={now}
          onPickRoom={setPickedRoom}
        />
      </ScrollView>
      <ReportSheet room={pickedRoom} onClose={() => setPickedRoom(null)} onReported={refresh} />
    </>
  );
}

const styles = StyleSheet.create({
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 14, padding: 24 },
  centerText: { textAlign: "center" },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
});
