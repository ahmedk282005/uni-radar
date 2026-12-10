import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { PillButton } from "@/components/ui/PillButton";
import { campusMapInfo, mapTotalText, peopleText, somewhereText } from "@/features/campus-map/campus-counts";
import { CampusMap } from "@/features/campus-map/CampusMap";
import { campusMapStrings } from "@/features/campus-map/strings";
import { useCampusCounts } from "@/features/campus-map/use-campus-counts";
import { rememberCampusPart } from "@/features/events/campus-part";
import { shortBuildingName } from "@/features/presence/status-display";
import { studySpacesStrings } from "@/features/study-spaces/strings";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// The map data's licence (ODbL) asks for this credit wherever the map is shown.
const OSM_COPYRIGHT_URL = "https://www.openstreetmap.org/copyright";

// The TUHH campus map (#125), opened from the campus card on the radar: how many people using
// Campus Radar are in each building right now. Numbers only, never who (CLAUDE.md privacy rule 6).
export default function CampusMapScreen() {
  const { colors } = useTheme();
  const s = useStrings(campusMapStrings);
  const common = useStrings(commonStrings);
  const study = useStrings(studySpacesStrings);
  const insets = useSafeAreaInsets();
  const { counts, error, isRefreshing, refresh } = useCampusCounts();
  const [selected, setSelected] = useState<string | null>(null);

  const byBuilding = counts?.byBuilding ?? new Map<string, number>();
  const somewhere = counts === null ? null : somewhereText(counts.somewhere);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {counts !== null ? (
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <TitleWithInfo title={mapTotalText(counts.total)} variant="heading" info={campusMapInfo()} />
              {somewhere !== null && <AppText variant="caption">{somewhere}</AppText>}
            </View>
            {/* How full the learning rooms are (#222), next to the numbers they go with. */}
            <PillButton
              title={study.title}
              icon={{ ios: "books.vertical", android: "menu_book" }}
              onPress={() => {
                // Study spaces live in the Campus tab (#222): open it on that part.
                rememberCampusPart("study");
                router.navigate("/campus");
              }}
              accessibilityLabel={study.openStudySpaces}
            />
          </View>
        ) : error !== null ? (
          <View style={styles.errorRow}>
            <AppText variant="caption" tone="danger" style={styles.errorText}>
              {error}
            </AppText>
            <Button title={common.retry} variant="secondary" onPress={refresh} loading={isRefreshing} />
          </View>
        ) : (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={colors.primary} />
            <AppText variant="caption">{s.counting}</AppText>
          </View>
        )}
      </View>

      <CampusMap byBuilding={byBuilding} selected={selected} onSelect={setSelected} />

      <View style={[styles.footer, { paddingBottom: 12 + insets.bottom }]} pointerEvents="box-none">
        {selected !== null && (
          <View
            style={[styles.buildingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            accessibilityLiveRegion="polite"
          >
            <AppText variant="heading">{shortBuildingName(selected)}</AppText>
            <AppText variant="caption" tone={(byBuilding.get(selected) ?? 0) > 0 ? "here" : "muted"}>
              {peopleText(byBuilding.get(selected) ?? 0)}
            </AppText>
          </View>
        )}
        <Pressable
          onPress={() => Linking.openURL(OSM_COPYRIGHT_URL)}
          accessibilityRole="link"
          hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
          style={[styles.credit, { backgroundColor: colors.surface }]}
        >
          <AppText variant="caption" style={styles.creditText}>
            {s.osmCredit}
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    minHeight: 68,
    justifyContent: "center",
    gap: 2,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerText: { flex: 1, gap: 2 },
  loadingRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  errorRow: { gap: 10 },
  errorText: { flexShrink: 1 },
  footer: { position: "absolute", left: 16, right: 16, bottom: 0, alignItems: "flex-end", gap: 10 },
  buildingCard: {
    alignSelf: "stretch",
    padding: 16,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  credit: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, opacity: 0.9 },
  creditText: { fontSize: 11, lineHeight: 15 },
});
