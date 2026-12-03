import { useEffect, useState } from "react";
import { ActivityIndicator, Button, StyleSheet, Text, TextInput, View } from "react-native";

import { MAX_DISPLAY_NAME_LENGTH, validateDisplayName } from "@/features/auth/validation";

import { fetchMyDisplayName, updateDisplayName } from "./account-api";

type DisplayNameRowProps = {
  userId: string;
};

export function DisplayNameRow({ userId }: DisplayNameRowProps) {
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
      setMessage({ text: e instanceof Error ? e.message : "Couldn't load your name.", isError: true });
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
      setMessage({ text: "Saved.", isError: false });
    } catch (e) {
      setMessage({ text: e instanceof Error ? e.message : "Couldn't save your name.", isError: true });
    } finally {
      setIsSaving(false);
    }
  }

  if (savedName === null) {
    return (
      <View style={styles.row}>
        <Text style={styles.label}>Your name</Text>
        {message === null ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <View style={styles.errorBox}>
            <Text style={styles.error}>{message.text}</Text>
            <Button title="Try again" onPress={load} />
          </View>
        )}
      </View>
    );
  }

  const hasChanged = name.trim() !== savedName;

  return (
    <View style={styles.row}>
      <Text style={styles.label}>Your name</Text>
      <Text style={styles.hint}>What your friends see in their list.</Text>
      <View style={styles.line}>
        <TextInput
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
          accessibilityLabel="Your name"
        />
        {isSaving ? (
          <ActivityIndicator style={styles.saveButton} />
        ) : (
          <View style={styles.saveButton}>
            <Button title="Save" onPress={handleSave} disabled={!hasChanged} />
          </View>
        )}
      </View>
      {message !== null && (
        <Text style={message.isError ? styles.error : styles.success}>{message.text}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: 16, paddingVertical: 12 },
  label: { fontSize: 17, fontWeight: "600" },
  hint: { marginTop: 2, fontSize: 13, color: "#666666" },
  line: { marginTop: 8, flexDirection: "row", alignItems: "center" },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#cccccc",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
  },
  saveButton: { marginLeft: 8, minWidth: 64, alignItems: "center" },
  loading: { marginTop: 8, alignSelf: "flex-start" },
  errorBox: { marginTop: 8, alignItems: "flex-start" },
  error: { marginTop: 6, color: "#b3261e" },
  success: { marginTop: 6, color: "#1e7b34" },
});
