import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/ui/Button";
import { useStrings } from "@/lib/i18n/strings";

import { confirmBlock } from "./confirm-block";
import { ReportSheet } from "./ReportSheet";
import { safetyStrings } from "./strings";

// "Report" and "Block" for one person (#173): in a friend's sheet, a group member's sheet and on
// a friend request.
export function PersonSafetyButtons({ id, name, onBlocked }: { id: string; name: string; onBlocked: () => void }) {
  const s = useStrings(safetyStrings);
  const [isReporting, setIsReporting] = useState(false);
  return (
    <View style={styles.row}>
      <Button title={s.report} variant="plain" onPress={() => setIsReporting(true)} accessibilityLabel={s.reportPerson(name)} />
      <Button title={s.block} variant="plain" onPress={() => confirmBlock(id, name, onBlocked)} />
      {isReporting && (
        <ReportSheet target={{ kind: "person", id, name }} onClose={() => setIsReporting(false)} onBlocked={onBlocked} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "center", gap: 16 },
});
