import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { useStrings } from "@/lib/i18n/strings";

import { detectionStrings } from "./strings";

// In Settings on a tablet, where the "Automatic detection" switch would be: says why there's
// none, so nobody looks for it (see IS_TABLET).
export function TabletDetectionNote() {
  const s = useStrings(detectionStrings);
  return (
    <View style={styles.row}>
      <AppText variant="bodyStrong">{s.automaticDetection}</AppText>
      <AppText variant="caption">{s.phonesOnly}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 16, gap: 2 },
});
