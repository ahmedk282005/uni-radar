import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { chooseStatus, type StatusChoice } from "@/features/settings/choose-status";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { MAX_NOTE_LENGTH, setMyNote } from "./my-status";
import { visibleNote } from "./status-display";
import { presenceStrings } from "./strings";
import type { Member } from "./types";

type StatusSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  me: Member;
  now: Date;
  // Reloads the radar; awaited so the sheet shows the saved state.
  onChanged: () => Promise<void>;
};

export function StatusSheet({ isOpen, onClose, userId, me, now, onChanged }: StatusSheetProps) {
  const { colors } = useTheme();
  const s = useStrings(presenceStrings);
  const common = useStrings(commonStrings);
  const noteIdeas = [s.noteIdea1, s.noteIdea2, s.noteIdea3, s.noteIdea4];
  const choices: { value: StatusChoice; title: string; text: string }[] = [
    { value: "at_uni", title: s.atUni, text: s.atUniText },
    { value: "not_at_uni", title: s.notAtUni, text: s.notAtUniText },
    { value: "hidden", title: s.ghostModeTitle, text: s.ghostModeText },
  ];
  const [busy, setBusy] = useState<StatusChoice | "note" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const savedNote = visibleNote(me, now);
  const [note, setNote] = useState(savedNote ?? "");

  async function run(what: StatusChoice | "note", action: () => Promise<void>) {
    setBusy(what);
    setError(null);
    try {
      await action();
      // Felt as soon as the server has it, before the radar finishes reloading.
      haptic("success");
      await onChanged();
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setBusy(null);
    }
  }

  const isAtUni = me.status === "at_uni";
  const noteChanged = note.trim() !== (savedNote ?? "");

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={s.yourStatus}
      subtitle={s.yourStatusSubtitle}
    >
      <View accessibilityRole="radiogroup" style={styles.choices}>
        {choices.map((choice) => {
          const isSelected = me.status === choice.value;
          return (
            <Pressable
              key={choice.value}
              onPress={() => run(choice.value, () => chooseStatus(userId, me.status, choice.value))}
              disabled={busy !== null}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected, busy: busy === choice.value }}
              style={({ pressed }) => [
                styles.choice,
                {
                  borderColor: isSelected ? colors.primary : colors.border,
                  backgroundColor: isSelected ? colors.accentSoft : colors.surface,
                },
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.radio, { borderColor: isSelected ? colors.primary : colors.textMuted }]}>
                {isSelected && <View style={[styles.radioDot, { backgroundColor: colors.primary }]} />}
              </View>
              <View style={styles.choiceText}>
                <AppText variant="bodyStrong">{busy === choice.value ? s.saving : choice.title}</AppText>
                <AppText variant="caption">{choice.text}</AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      {isAtUni && (
        <View style={styles.noteBox}>
          <AppText variant="heading">{s.noteForFriends}</AppText>
          <TextField
            value={note}
            onChangeText={setNote}
            placeholder={s.notePlaceholder}
            maxLength={MAX_NOTE_LENGTH}
            returnKeyType="done"
            onSubmitEditing={() => run("note", () => setMyNote(userId, note))}
            accessibilityLabel={s.noteForFriends}
          />
          <View style={styles.ideas}>
            {noteIdeas.map((idea) => (
              <Chip key={idea} label={idea} onPress={() => setNote(idea)} />
            ))}
          </View>
          <AppText variant="caption">
            {note.length}/{MAX_NOTE_LENGTH} · {s.noteGone}
          </AppText>
          <View style={styles.noteActions}>
            {savedNote !== null && (
              <Button
                title={s.removeNote}
                variant="secondary"
                style={styles.flex}
                disabled={busy !== null}
                onPress={() => {
                  setNote("");
                  run("note", () => setMyNote(userId, null));
                }}
              />
            )}
            <Button
              title={s.postNote}
              style={styles.flex}
              disabled={!noteChanged || note.trim() === "" || busy !== null}
              loading={busy === "note"}
              onPress={() => run("note", () => setMyNote(userId, note))}
            />
          </View>
        </View>
      )}

      {error !== null && (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  choices: { gap: 8 },
  choice: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.5,
  },
  pressed: { opacity: 0.75 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  choiceText: { flex: 1 },
  noteBox: { marginTop: 14, gap: 10 },
  ideas: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  noteActions: { flexDirection: "row", gap: 10 },
  flex: { flex: 1 },
});
