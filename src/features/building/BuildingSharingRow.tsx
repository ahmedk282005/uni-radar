import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { TitleWithInfo } from "@/components/ui/InfoButton";
import { Toggle } from "@/components/ui/Toggle";
import { useStrings } from "@/lib/i18n/strings";
import { buildingStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { isBuildingSharingOn, setBuildingSharing } from "./building-storage";
import { updateBuilding } from "./update-building";

type BuildingSharingRowProps = {
  userId: string;
};


// "Show my building" in Settings, under automatic detection. Off until turned on (opt-in).
export function BuildingSharingRow({ userId }: BuildingSharingRowProps) {
  const { colors } = useTheme();
  const s = useStrings(buildingStrings);
  const [isOn, setIsOn] = useState(() => isBuildingSharingOn(userId));
  const [isBusy, setIsBusy] = useState(false);

  // The tabs stay open in the background, so this row was built before the radar's card (#202)
  // switched sharing on: read it again whenever Settings comes back to the front.
  useFocusEffect(
    useCallback(() => {
      setIsOn(isBuildingSharingOn(userId));
    }, [userId]),
  );

  async function handleChange(value: boolean) {
    setBuildingSharing(userId, value);
    setIsOn(value);
    setIsBusy(true);
    // Turning it on shares the building at once (when on campus); turning it off removes it.
    // Never throws; anything not saved is retried with the next detection check.
    await updateBuilding();
    setIsBusy(false);
  }

  return (
    <View style={styles.row}>
      <View style={styles.text}>
        <TitleWithInfo title={s.showMyBuilding} tuck info={{ title: s.showMyBuilding, text: [s.info1, s.info2, s.info3] }} />
      </View>
      {isBusy && <ActivityIndicator style={styles.spinner} color={colors.primary} />}
      <Toggle value={isOn} onValueChange={handleChange} disabled={isBusy} accessibilityLabel={s.showMyBuilding} />
    </View>
  );
}

const styles = StyleSheet.create({
  // Less padding than other rows: the title line brings 11 pt of its own above and below, the
  // room its ⓘ's touch area needs (TitleWithInfo `tuck`).
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 5 },
  text: { flex: 1, paddingRight: 8, paddingVertical: 11 },
  spinner: { marginRight: 8 },
});
