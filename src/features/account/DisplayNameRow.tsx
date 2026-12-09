import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { MAX_DISPLAY_NAME_LENGTH, validateDisplayName } from "@/features/auth/validation";
import { settingsStrings } from "@/features/settings/strings";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { fetchMyDisplayName, updateDisplayName } from "./account-api";

type DisplayNameRowProps = {
  userId: string;
};

export function DisplayNameRow({ userId }: DisplayNameRowProps) {
  const { colors } = useTheme();
  const s = useStrings(settingsStrings);
  const common = useStrings(commonStrings);
  // The name as saved on the server; null until loaded.
  const [savedName, setSavedName] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  async function load() {
    setMessage(null);
    try {
      const loaded = await fetchMyDisplayName(userId);
      setSavedName(loaded);
      setName(loaded);
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : s.couldNotLoadName, isError: true });
    }
  }

  useEffect(() => {
    load();
  }, [userId]);

  async function handleSave() {
    const problem = validateDisplayName(name);
    if (problem !== null) {
      setMessage({ text: problem, isError: true });
      return;
    }
    setIsSaving(true);
    setMessage(null);
    try {
      await updateDisplayName(userId, name);
      setSavedName(name.trim());
      setName(name.trim());
      setMessage({ text: s.saved, isError: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : s.couldNotSaveName, isError: true });
    } finally {
      setIsSaving(false);
    }
  }

  if (savedName === null) {
    return (
      <View style={styles.row}>
        <AppText variant="bodyStrong">{s.yourName}</AppText>
        {message === null ? (
          <ActivityIndicator style={styles.loading} color={colors.primary} />
        ) : (
          <View style={styles.errorBox}>
            <AppText variant="caption" tone="danger">
              {message.text}
            </AppText>
            <Button title={common.retry} variant="plain" onPress={load} />
          </View>
        )}
      </View>
    );
  }

  const hasChanged = name.trim() !== savedName;

  return (
    <View style={styles.row}>
      <AppText variant="bodyStrong">{s.yourName}</AppText>
      <View style={styles.line}>
        <TextField
          style={styles.input}
          value={name}
          onChangeText={(text) => {
            setName(text);
            setMessage(null);
          }}
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          autoCapitalize="words"
          autoComplete="name"
          returnKeyType="done"
          onSubmitEditing={handleSave}
          accessibilityLabel={s.yourName}
        />
        <Button title={common.save} variant="secondary" onPress={handleSave} loading={isSaving} disabled={!hasChanged} />
      </View>
      {message !== null && (
        <AppText variant="caption" tone={message.isError ? "danger" : "here"} style={styles.message}>
          {message.text}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16, gap: 2 },
  line: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 10 },
  // minWidth 0: on the web a text field is otherwise at least as wide as its default size and
  // pushes "Save" out of the card.
  input: { flex: 1, minWidth: 0 },
  loading: { marginTop: 8, alignSelf: "flex-start" },
  errorBox: { marginTop: 8, alignItems: "flex-start" },
  message: { marginTop: 6 },
});
