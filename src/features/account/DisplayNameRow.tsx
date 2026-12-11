import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { SettingsRow } from "@/components/ui/SettingsRow";
import { Sheet } from "@/components/ui/Sheet";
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

// Settings → Profile → "Name": the name shows on the right like in the phone's own settings;
// a tap opens a small sheet to change it (#297). An always-open text field with a Save button
// made the whole tab look like a form.
export function DisplayNameRow({ userId }: DisplayNameRowProps) {
  const { colors } = useTheme();
  const s = useStrings(settingsStrings);
  const common = useStrings(commonStrings);
  // The name as saved on the server; null until loaded.
  const [savedName, setSavedName] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  async function load() {
    setLoadError(null);
    try {
      setSavedName(await fetchMyDisplayName(userId));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : s.couldNotLoadName);
    }
  }

  useEffect(() => {
    load();
  }, [userId]);

  if (savedName === null) {
    return (
      <View style={styles.loadingRow}>
        <AppText variant="bodyStrong" style={styles.flex}>
          {s.name}
        </AppText>
        {loadError === null ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <Button title={common.retry} variant="plain" onPress={load} />
        )}
        {loadError !== null && (
          <AppText variant="caption" tone="danger" style={styles.fullWidth}>
            {loadError}
          </AppText>
        )}
      </View>
    );
  }

  return (
    <>
      <SettingsRow
        title={s.name}
        value={savedName}
        onPress={() => setIsEditing(true)}
        accessibilityLabel={`${s.name}: ${savedName}`}
        accessibilityHint={s.changeName}
      />
      {isEditing && (
        <NameSheet
          userId={userId}
          savedName={savedName}
          onSaved={(name) => {
            setSavedName(name);
            setIsEditing(false);
          }}
          onClose={() => setIsEditing(false)}
        />
      )}
    </>
  );
}

type NameSheetProps = {
  userId: string;
  savedName: string;
  onSaved: (name: string) => void;
  onClose: () => void;
};

function NameSheet({ userId, savedName, onSaved, onClose }: NameSheetProps) {
  const s = useStrings(settingsStrings);
  const common = useStrings(commonStrings);
  const [name, setName] = useState(savedName);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    const problem = validateDisplayName(name);
    if (problem !== null) {
      setError(problem);
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      await updateDisplayName(userId, name);
      onSaved(name.trim());
    } catch (e) {
      setError(e instanceof Error ? e.message : s.couldNotSaveName);
      setIsSaving(false);
    }
  }

  return (
    <Sheet isOpen onClose={onClose} title={s.changeName} subtitle={s.nameSubtitle}>
      <TextField
        value={name}
        onChangeText={(text) => {
          setName(text);
          setError(null);
        }}
        maxLength={MAX_DISPLAY_NAME_LENGTH}
        autoCapitalize="words"
        autoComplete="name"
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleSave}
        accessibilityLabel={s.name}
      />
      {error !== null && (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      )}
      <Button title={common.save} onPress={handleSave} loading={isSaving} disabled={name.trim() === savedName} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  loadingRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", minHeight: 52, paddingHorizontal: 16, paddingVertical: 8 },
  flex: { flex: 1 },
  fullWidth: { width: "100%", marginBottom: 4 },
});
