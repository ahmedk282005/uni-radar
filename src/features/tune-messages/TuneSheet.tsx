import { useEffect, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { Toggle } from "@/components/ui/Toggle";
import { TUNE_URL } from "@/features/uni-links/uni-links";
import { confirmAction } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { formatDayTime } from "@/lib/time";

import type { AddResult } from "./check-tune";
import { tuneStrings } from "./strings";
import { noticePermission, TUNE_NOTICES_SUPPORTED, type NoticePermission } from "./tune-notify";
import type { StoredTune } from "./tune-storage";

type Props = {
  isOpen: boolean;
  // Opened from "Add your TUNE feed" or "Use another link" rather than from the settings button.
  startsWithAdding: boolean;
  onClose: () => void;
  stored: StoredTune | null;
  now: Date;
  isChecking: boolean;
  add: (input: string) => Promise<AddResult>;
  checkNow: () => Promise<void>;
  setNotify: (notify: boolean) => Promise<void>;
  remove: () => Promise<void>;
};

// Adding the TUNE feed link (#333), or, once it's there, the switch for notifications, "Check now",
// another link and "Remove". When background checks run is explained behind the section's ⓘ.
export function TuneSheet(props: Props) {
  const { isOpen, startsWithAdding, onClose, stored, now, isChecking } = props;
  const s = useStrings(tuneStrings);
  // "Use another link" shows the adding steps again for an added feed.
  const [isReplacing, setIsReplacing] = useState(false);
  const [link, setLink] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setIsReplacing(false);
    setLink("");
    setError(null);
    onClose();
  }

  async function add() {
    setError(null);
    setIsAdding(true);
    const result = await props.add(link);
    setIsAdding(false);
    if (result.ok) {
      haptic("success");
      close();
      // Adding switches notifications on; say so at once if the phone won't show them.
      void askToAllowIfBlocked(s);
    } else {
      haptic("error");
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
        void props.remove();
        close();
      },
    });
  }

  if (stored !== null && !isReplacing && !startsWithAdding) {
    return (
      <Sheet isOpen={isOpen} onClose={close} title={s.title} subtitle={s.checkedAt(formatDayTime(new Date(stored.checkedAt), now))}>
        {TUNE_NOTICES_SUPPORTED && <NotifyRow isOn={stored.notify} isOpen={isOpen} setNotify={props.setNotify} />}
        <Button title={s.checkNow} onPress={() => void props.checkNow()} loading={isChecking} />
        <Button title={s.replace} variant="secondary" onPress={() => setIsReplacing(true)} />
        <Button title={s.remove} variant="danger" onPress={confirmRemove} />
      </Sheet>
    );
  }

  return (
    <Sheet isOpen={isOpen} onClose={close} title={s.sheetTitle}>
      <Step number={1} text={s.step1} />
      <Step number={2} text={s.step2} />
      <Step number={3} text={s.step3} />
      <Button title={s.openTune} variant="plain" onPress={() => void Linking.openURL(TUNE_URL).catch(() => undefined)} />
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
        onSubmitEditing={() => void add()}
      />
      <Button title={s.add} onPress={() => void add()} loading={isAdding} disabled={link.trim() === ""} />
      {error !== null && (
        <AppText variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
      <AppText variant="caption">{s.linkIsPrivate}</AppText>
    </Sheet>
  );
}

// "Notify me about new messages", and a way out when the phone blocks notifications. When
// notifications come is explained behind the section's ⓘ only, not again here (owner, Dec 14).
function NotifyRow({ isOn, isOpen, setNotify }: { isOn: boolean; isOpen: boolean; setNotify: (notify: boolean) => Promise<void> }) {
  const s = useStrings(tuneStrings);
  const [permission, setPermission] = useState<NoticePermission | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // Looked at each time the sheet opens: it may have been allowed in the phone's settings since.
  useEffect(() => {
    if (!isOpen) return;
    noticePermission()
      .then(setPermission)
      .catch(() => setPermission(null));
  }, [isOpen]);

  // Switching off asks first; switching on happens at once (and asks to allow notifications if
  // the phone blocks them).
  function onToggle(value: boolean) {
    if (value) {
      void change(true);
      return;
    }
    confirmAction({
      title: s.turnOffTitle,
      message: s.turnOffText,
      confirmLabel: s.turnOff,
      onConfirm: () => void change(false),
    });
  }

  async function change(value: boolean) {
    setIsBusy(true);
    await setNotify(value);
    const now = await noticePermission().catch(() => null);
    setPermission(now);
    setIsBusy(false);
    if (value && now === "blocked") {
      askToAllow(s);
    }
  }

  const isBlocked = isOn && permission === "blocked";

  return (
    <View style={styles.notify}>
      <View style={styles.line}>
        <AppText variant="bodyStrong" style={styles.flex}>
          {s.notify}
        </AppText>
        <Toggle value={isOn} onValueChange={onToggle} disabled={isBusy} accessibilityLabel={s.notify} />
      </View>
      {isBlocked && (
        <>
          <AppText variant="caption" tone="danger">
            {s.blockedInSettings}
          </AppText>
          <Button title={s.openPhoneSettings} variant="secondary" onPress={() => void Linking.openSettings()} />
        </>
      )}
    </View>
  );
}

type AllowWords = { notificationsOffTitle: string; notificationsOffText: string; openPhoneSettings: string };

// The switch is on but the phone blocks the notifications (owner, Dec 14): ask straight away to
// allow them in the phone's settings: after a "no", the phone often won't ask again by itself.
function askToAllow(s: AllowWords) {
  confirmAction({
    title: s.notificationsOffTitle,
    message: s.notificationsOffText,
    confirmLabel: s.openPhoneSettings,
    onConfirm: () => void Linking.openSettings(),
  });
}

async function askToAllowIfBlocked(s: AllowWords) {
  if (TUNE_NOTICES_SUPPORTED && (await noticePermission().catch(() => null)) === "blocked") {
    askToAllow(s);
  }
}

function Step({ number, text }: { number: number; text: string }) {
  return (
    <View style={styles.step}>
      <AppText variant="bodyStrong" tone="primary" style={styles.stepNumber}>
        {number}
      </AppText>
      <AppText variant="body" style={styles.flex}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  notify: { gap: 8, marginBottom: 6 },
  line: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  step: { flexDirection: "row", gap: 10 },
  stepNumber: { width: 18 },
});
