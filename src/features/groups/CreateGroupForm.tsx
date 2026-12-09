import { useState } from "react";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";

import { formStyles as styles } from "./form-styles";
import { createGroup } from "./groups-api";
import { MAX_GROUP_NAME_LENGTH, validateGroupName } from "./invite-code";
import { groupStrings } from "./strings";
import type { Group } from "./types";

export function CreateGroupForm({ onCreated }: { onCreated: (group: Group) => void }) {
  const s = useStrings(groupStrings);
  const common = useStrings(commonStrings);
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
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <Card>
      <AppText variant="heading" style={styles.title}>
        {s.createNewGroup}
      </AppText>
      <TextField
        style={styles.input}
        placeholder={s.groupNamePlaceholder}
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
      <Button title={s.createGroup} variant="secondary" onPress={handleCreate} loading={isCreating} />
    </Card>
  );
}
