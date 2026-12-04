import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { haptic } from "@/lib/haptics";
import { chooseStatus, type StatusChoice } from "@/features/settings/choose-status";
import { useTheme } from "@/theme/ThemeProvider";

import { MAX_NOTE_LENGTH, setMyNote } from "./my-status";
import { visibleNote } from "./status-display";
import type { Member } from "./types";

const NOTE_IDEAS = ["Mensa at 12?", "in the library", "free after 2", "exam mode, don't disturb"];

const CHOICES: { value: StatusChoice; title: string; text: string }[] = [
  { value: "at_uni", title: "At uni", text: "Friends see you're here and since when." },
  { value: "not_at_uni", title: "Not at uni", text: "Until detection sees you arrive." },
  { value: "hidden", title: "Ghost mode", text: "Hidden from every group. Nothing is sent." },
];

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
      setError(e instanceof Error ? e.message : "Something went wrong.");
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
      title="Your status"
      subtitle="Detection sets this for you. Change it if it got it wrong."
    >
      <View accessibilityRole="radiogroup" style={styles.choices}>
        {CHOICES.map((choice) => {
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
                <AppText variant="bodyStrong">{busy === choice.value ? "Saving…" : choice.title}</AppText>
                <AppText variant="caption">{choice.text}</AppText>
              </View>
            </Pressable>
          );
        })}
      </View>

      {isAtUni && (
        <View style={styles.noteBox}>
          <AppText variant="heading">Note for your friends</AppText>
          <TextField
            value={note}
            onChangeText={setNote}
            placeholder="e.g. in the library till 3"
            maxLength={MAX_NOTE_LENGTH}
            returnKeyType="done"
            onSubmitEditing={() => run("note", () => setMyNote(userId, note))}
            accessibilityLabel="Note for your friends"
          />
          <View style={styles.ideas}>
            {NOTE_IDEAS.map((idea) => (
              <Chip key={idea} label={idea} onPress={() => setNote(idea)} />
            ))}
          </View>
          <AppText variant="caption">
            {note.length}/{MAX_NOTE_LENGTH} · Gone when you leave campus or at midnight.
          </AppText>
          <View style={styles.noteActions}>
            {savedNote !== null && (
              <Button
                title="Remove"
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
              title="Post note"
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

      <View style={[styles.privacy, { backgroundColor: colors.surfaceMuted }]}>
        <AppText variant="caption">
          Friends see only “at uni” or “not at uni”, since when, and your note. Never where you are.
        </AppText>
      </View>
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
  privacy: { marginTop: 8, padding: 14, borderRadius: 14 },
});
