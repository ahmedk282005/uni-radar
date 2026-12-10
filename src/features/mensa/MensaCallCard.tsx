import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { TitleWithInfo } from "@/components/ui/InfoButton";
import { CountPills } from "@/features/campus/CountPills";
import type { TodayCount } from "@/features/campus/today-counts";
import { useStrings } from "@/lib/i18n/strings";

import { MENSA_CALL_SLOTS, type MensaCallSlot } from "./mensa-call";
import { mensaStrings } from "./strings";

// "Who's going to the Mensa?" (#285): pick a time for today, see how many picked each one. Numbers
// only, never who; gone tomorrow.
export function MensaCallCard({
  counts,
  error,
  onPick,
}: {
  counts: TodayCount<MensaCallSlot>[] | null;
  error: string | null;
  onPick: (slot: MensaCallSlot) => void;
}) {
  const s = useStrings(mensaStrings);
  if (counts === null && error === null) {
    return null;
  }
  const pills = MENSA_CALL_SLOTS.map((slot) => {
    const count = counts?.find((c) => c.choice === slot);
    const people = count?.people ?? 0;
    const mine = count?.mine ?? false;
    return { key: slot, text: slot, people, mine, accessibilityLabel: s.callSlotLabel(slot, people, mine) };
  });
  return (
    <Card>
      <TitleWithInfo
        title={s.callTitle}
        variant="label"
        tuck
        info={{ title: s.callInfoTitle, text: [s.callInfo1, s.callInfo2] }}
      />
      {counts !== null && (
        <View style={styles.pills}>
          <CountPills pills={pills} onPress={(key) => onPick(key as MensaCallSlot)} />
        </View>
      )}
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  error: { marginTop: 8 },
  pills: { marginTop: 10 },
});
