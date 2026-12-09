import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { dateKey, LUNCH_OVER_HOUR } from "@/features/mensa/menu";
import { LUNCH_PLAN_HREF } from "@/features/notifications/notification-actions";
import { useStrings } from "@/lib/i18n/strings";

import { happyHourStart } from "./happy-hour";
import { reminderStrings } from "./strings";

type MensaDayExtrasProps = {
  // The day the Mensa view shows, "2026-12-10".
  day: string;
  now: Date;
};

// Under the day's title on the Mensa view: when the Cafeteria's happy hour starts that day
// (#220), and on today's menu until lunch is over "Who's coming to lunch?" (#219), which opens
// "+ New plan" on the radar with Mensa filled in, like the button under the 11:00 reminder. Kept
// out of MensaView.tsx so the menu's own file stays about the menu.
export function MensaDayExtras({ day, now }: MensaDayExtrasProps) {
  const s = useStrings(reminderStrings);
  const router = useRouter();
  const { groups } = useMyGroups();
  const start = happyHourStart("cafeteria", day);
  // Plans belong to a group, so without one there's nobody to ask.
  const canAskForLunch = groups.length > 0 && day === dateKey(now) && now.getHours() < LUNCH_OVER_HOUR;

  if (start === null && !canAskForLunch) {
    return null;
  }
  return (
    <View style={styles.extras}>
      {start !== null && (
        <AppText variant="caption">{s.happyHourLine(`${String(start[0]).padStart(2, "0")}:${String(start[1]).padStart(2, "0")}`)}</AppText>
      )}
      {canAskForLunch && (
        <Button title={s.whosComingToLunch} variant="secondary" onPress={() => router.navigate(LUNCH_PLAN_HREF)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  extras: { gap: 12 },
});
