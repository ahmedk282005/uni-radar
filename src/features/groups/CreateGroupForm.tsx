import { useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { haptic } from "@/lib/haptics";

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
      haptic("success");
      onCreated(group);
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <Card>
      <AppText variant="heading" style={styles.title}>
        Create a new group
      </AppText>
      <TextField
        style={styles.input}
        placeholder="Group name, e.g. TUHH Lerngruppe"
        value={groupName}
        onChangeText={setGroupName}
        maxLength={MAX_GROUP_NAME_LENGTH}
        onSubmitEditing={handleCreate}
      />
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
      <Button title="Create group" variant="secondary" onPress={handleCreate} loading={isCreating} />
    </Card>
  );
}
