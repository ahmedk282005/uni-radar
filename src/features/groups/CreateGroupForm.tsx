import { useState } from "react";
import { ActivityIndicator, Button, Text, TextInput, View } from "react-native";

import { formStyles as styles } from "./form-styles";
import { createGroup } from "./groups-api";
import { MAX_GROUP_NAME_LENGTH, validateGroupName } from "./invite-code";
import type { Group } from "./types";

export function CreateGroupForm({ onCreated }: { onCreated: (group: Group) => void }) {
  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  async function handleCreate() {
    const inputError = validateGroupName(groupName);
    if (inputError !== null) {
      setError(inputError);
      return;
    }
    setError(null);
    setIsCreating(true);
    try {
      const group = await createGroup(groupName);
      setGroupName("");
      onCreated(group);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Create a new group</Text>
      <TextInput
        style={styles.input}
        placeholder="Group name, e.g. TUHH Lerngruppe"
        value={groupName}
        onChangeText={setGroupName}
        maxLength={MAX_GROUP_NAME_LENGTH}
        onSubmitEditing={handleCreate}
      />
      {error !== null && <Text style={styles.error}>{error}</Text>}
      <Button title="Create group" onPress={handleCreate} disabled={isCreating} />
      {isCreating && <ActivityIndicator style={styles.spinner} />}
    </View>
  );
}
