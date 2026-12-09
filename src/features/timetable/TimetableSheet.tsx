import { useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { TUNE_URL } from "@/features/uni-links/uni-links";
import { confirmAction } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { currentLanguage, useStrings } from "@/lib/i18n/strings";
import { formatDayTime } from "@/lib/time";

import { timetableStrings } from "./strings";
import type { StoredTimetable } from "./timetable-storage";
import type { ActionResult } from "./use-timetable";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  timetable: StoredTimetable | null;
  now: Date;
  isUpdating: boolean;
  addFromLink: (input: string) => Promise<ActionResult>;
  addFromFile: () => Promise<ActionResult>;
  updateNow: () => Promise<ActionResult>;
  remove: () => void;
};

// Adding the timetable from TUNE, or changing it (#227). Two ways in, both without a new native
// module: TUNE's calendar link (kept up to date by the phone) or a downloaded .ics file. Which
// one TUNE offers is still to be seen on a real account, so the steps mention both.
export function TimetableSheet(props: Props) {
  const { isOpen, onClose, timetable, now, isUpdating } = props;
  const s = useStrings(timetableStrings);
  // "Replace" shows the adding steps again for an existing timetable.
  const [isReplacing, setIsReplacing] = useState(false);
  const [link, setLink] = useState("");
  const [isSavingLink, setIsSavingLink] = useState(false);
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showAdding = timetable === null || isReplacing;

  function close() {
    setIsReplacing(false);
    setLink("");
    setError(null);
    onClose();
  }

  function report(result: ActionResult): void {
    if (result.ok) {
      haptic("success");
      close();
    } else if (!("canceled" in result)) {
      haptic("error");
      setError(result.message);
    }
  }

  async function saveLink() {
    setError(null);
    setIsSavingLink(true);
    report(await props.addFromLink(link));
    setIsSavingLink(false);
  }

  async function chooseFile() {
    setError(null);
    setIsPicking(true);
    report(await props.addFromFile());
    setIsPicking(false);
  }

  async function updateNow() {
    setError(null);
    const result = await props.updateNow();
    if (!result.ok && !("canceled" in result)) {
      setError(result.message);
    }
  }

  function confirmRemove() {
    confirmAction({
      title: s.removeTitle,
      message: s.removeText,
      confirmLabel: s.remove,
      isDestructive: true,
      onConfirm: () => {
        props.remove();
        close();
      },
    });
  }

  const errorText = error !== null && (
    <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
      {error}
    </AppText>
  );

  if (!showAdding && timetable !== null) {
    return (
      <Sheet isOpen={isOpen} onClose={close} title={s.title} subtitle={sourceLine(timetable, now, s)}>
        {timetable.source.kind === "link" && (
          <Button title={s.updateNow} onPress={updateNow} loading={isUpdating} />
        )}
        <Button title={s.replace} variant="secondary" onPress={() => setIsReplacing(true)} />
        {errorText}
        <Button title={s.remove} variant="danger" onPress={confirmRemove} />
      </Sheet>
    );
  }

  return (
    <Sheet isOpen={isOpen} onClose={close} title={s.sheetTitle}>
      <Step number={1} text={s.step1} />
      <Step number={2} text={s.step2} />
      <Step number={3} text={s.step3} />
      <Button
        title={s.openTune}
        variant="plain"
        onPress={() => void Linking.openURL(TUNE_URL).catch(() => undefined)}
      />
      <TextField
        label={s.linkLabel}
        placeholder={s.linkPlaceholder}
        value={link}
        onChangeText={(text) => {
          setLink(text);
          setError(null);
        }}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        returnKeyType="done"
        onSubmitEditing={saveLink}
      />
      <Button title={s.saveLink} onPress={saveLink} loading={isSavingLink} disabled={link.trim() === ""} />
      <AppText variant="caption">{s.linkIsPrivate}</AppText>
      <AppText variant="caption" style={styles.or}>
        {s.or}
      </AppText>
      <Button title={s.chooseFile} variant="secondary" onPress={chooseFile} loading={isPicking} />
      {errorText}
    </Sheet>
  );
}

function Step({ number, text }: { number: number; text: string }) {
  return (
    <View style={styles.step}>
      <AppText variant="bodyStrong" tone="primary" style={styles.stepNumber}>
        {number}
      </AppText>
      <AppText variant="body" style={styles.stepText}>
        {text}
      </AppText>
    </View>
  );
}

// "From your TUNE link · updated 10:32" / "From a file · added 9 Dec".
function sourceLine(
  timetable: StoredTimetable,
  now: Date,
  s: { fromLink: (time: string) => string; fromFile: (day: string) => string },
): string {
  const at = new Date(timetable.updatedAt);
  if (timetable.source.kind === "link") {
    return s.fromLink(formatDayTime(at, now));
  }
  const locale = currentLanguage() === "de" ? "de-DE" : "en-GB";
  return s.fromFile(at.toLocaleDateString(locale, { day: "numeric", month: "short" }));
}

const styles = StyleSheet.create({
  step: { flexDirection: "row", gap: 10 },
  stepNumber: { width: 18 },
  stepText: { flex: 1 },
  or: { textAlign: "center" },
});
