import { useState } from "react";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card, Divider, SectionTitle } from "@/components/ui/Card";
import { PillButton } from "@/components/ui/PillButton";
import { useStrings } from "@/lib/i18n/strings";
import { formatDayTime } from "@/lib/time";
import { useTheme } from "@/theme/ThemeProvider";

import { askToAllowIfBlocked } from "./ask-to-allow";
import { tuneStrings } from "./strings";
import { messageRows } from "./tune-feed";
import { TuneMessageRow } from "./TuneMessageRow";
import { TuneSheet } from "./TuneSheet";
import { TUNE_NOTICES_SUPPORTED } from "./tune-notify";
import { useNoticePermission } from "./use-notice-permission";
import { useTuneMessages } from "./use-tune-messages";

// How many rows show before "Show all": enough to see what's new, little enough that the library
// card below stays close.
const ROWS_FOLDED = 3;

// Your TUNE messages on the Wallet tab (#333), right under the TUNE button: new exam statuses and
// other personal messages, read by this phone from your private TUNE feed.
export function TuneMessagesSection({ userId }: { userId: string }) {
  const s = useStrings(tuneStrings);
  const { stored, isChecking, add, checkNow, setNotify, remove } = useTuneMessages(userId);
  // Which sheet is open: the settings of an added feed, or the adding steps (first time, or a
  // new link after TUNE stopped accepting the old one).
  const [sheet, setSheet] = useState<"settings" | "add" | null>(null);
  const [isUnfolded, setIsUnfolded] = useState(false);
  const { permission, recheck } = useNoticePermission();
  // Only for "updated at" and "today"; a new check redraws this anyway.
  const now = new Date();

  const info = { title: s.title, text: TUNE_NOTICES_SUPPORTED ? [s.info, s.whenChecked, s.staysHere] : [s.info, s.staysHere] };
  const rows = stored === null ? [] : messageRows(stored.messages);
  const shownRows = isUnfolded ? rows : rows.slice(0, ROWS_FOLDED);

  return (
    <View>
      <SectionTitle
        title={s.title}
        info={info}
        action={
          stored === null ? undefined : (
            <PillButton
              title={s.change}
              icon={{ ios: "gearshape", android: "settings" }}
              accessibilityLabel={s.changeLabel}
              onPress={() => setSheet("settings")}
            />
          )
        }
      />
      {stored === null ? (
        <EmptyCard onAdd={() => setSheet("add")} />
      ) : (
        <>
          <Card padded={false}>
            {rows.length === 0 ? (
              <AppText variant="body" tone="muted" style={styles.empty}>
                {s.noMessages}
              </AppText>
            ) : (
              shownRows.map((row, index) => (
                <View key={row.message.id}>
                  {index > 0 && <Divider />}
                  <TuneMessageRow row={row} now={now} />
                </View>
              ))
            )}
            {rows.length > ROWS_FOLDED && (
              <>
                <Divider />
                <FoldButton
                  label={isUnfolded ? s.showFewer : s.showAll(rows.length)}
                  isUnfolded={isUnfolded}
                  onPress={() => setIsUnfolded(!isUnfolded)}
                />
              </>
            )}
          </Card>
          {stored.problem === "refused" && (
            <View style={styles.problem}>
              <AppText variant="caption" tone="danger">
                {s.refused}
              </AppText>
              <Button title={s.replace} variant="secondary" onPress={() => setSheet("add")} />
            </View>
          )}
          {stored.problem === "offline" && (
            <AppText variant="caption" tone="danger" style={styles.problem}>
              {s.offline(formatDayTime(new Date(stored.checkedAt), now))}
            </AppText>
          )}
          {TUNE_NOTICES_SUPPORTED && !stored.notify && (
            <View style={styles.problem}>
              <AppText variant="caption" tone="danger">
                {s.notifyOffWarning}
              </AppText>
              <Button
                title={s.turnOn}
                variant="secondary"
                onPress={async () => {
                  await setNotify(true);
                  recheck();
                  await askToAllowIfBlocked(s);
                }}
              />
            </View>
          )}
          {stored.notify && permission === "blocked" && (
            <View style={styles.problem}>
              <AppText variant="caption" tone="danger">
                {s.phoneOffWarning}
              </AppText>
              <Button title={s.openPhoneSettings} variant="secondary" onPress={() => void Linking.openSettings()} />
            </View>
          )}
        </>
      )}
      <TuneSheet
        isOpen={sheet !== null}
        startsWithAdding={sheet === "add"}
        onClose={() => {
          setSheet(null);
          // The switch in the sheet may have changed what the warning under the list says.
          recheck();
        }}
        stored={stored}
        now={now}
        isChecking={isChecking}
        add={add}
        checkNow={checkNow}
        setNotify={setNotify}
        remove={remove}
      />
    </View>
  );
}

function EmptyCard({ onAdd }: { onAdd: () => void }) {
  const { colors } = useTheme();
  const s = useStrings(tuneStrings);
  return (
    <Card>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
          <Icon name={{ ios: "bell.badge", android: "notifications" }} size={26} color={colors.primary} />
        </View>
        <AppText variant="heading" style={styles.flex}>
          {s.emptyHeading}
        </AppText>
      </View>
      <Button title={s.addButton} onPress={onAdd} style={styles.firstButton} />
    </Card>
  );
}

function FoldButton({ label, isUnfolded, onPress }: { label: string; isUnfolded: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.fold, pressed && { backgroundColor: colors.surfaceMuted }]}
      accessibilityRole="button"
      accessibilityState={{ expanded: isUnfolded }}
    >
      <AppText variant="bodyStrong" tone="primary">
        {label}
      </AppText>
      <Icon
        name={isUnfolded ? { ios: "chevron.up", android: "expand_less" } : { ios: "chevron.down", android: "expand_more" }}
        size={18}
        color={colors.primary}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 14 },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  firstButton: { marginTop: 16 },
  empty: { padding: 16 },
  fold: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 44, paddingVertical: 10 },
  problem: { marginTop: 8, marginHorizontal: 4, gap: 8 },
});
