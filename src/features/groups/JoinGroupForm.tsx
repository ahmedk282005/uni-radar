import { useState } from "react";
import { StyleSheet } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TextField } from "@/components/ui/TextField";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";

import { formStyles as styles } from "./form-styles";
import { joinGroup } from "./groups-api";
import { INVITE_CODE_LENGTH, validateInviteCode } from "./invite-code";
import { ScanInviteButton } from "./ScanInviteButton";
import { groupStrings } from "./strings";
import type { Group } from "./types";

export function JoinGroupForm({ onJoined }: { onJoined: (group: Group) => void }) {
  const s = useStrings(groupStrings);
  const common = useStrings(commonStrings);
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  // `code` comes from the scanner; typing uses what's in the field.
  async function handleJoin(code: string = inviteCode) {
    const inputError = validateInviteCode(code);
    if (inputError !== null) {
      setError(inputError);
      return;
    }
    setError(null);
    setIsJoining(true);
    try {
      const group = await joinGroup(code);
      setInviteCode("");
      haptic("success");
      onJoined(group);
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setIsJoining(false);
    }
  }

  return (
    <Card>
      <AppText variant="heading" style={styles.title}>
        {s.joinWithCode}
      </AppText>
      <TextField
        style={styles.input}
        placeholder={s.inviteCodePlaceholder}
        value={inviteCode}
        onChangeText={setInviteCode}
        autoCapitalize="characters"
        autoCorrect={false}
        // A little room for spaces/dashes pasted from a chat; they are removed anyway.
        maxLength={INVITE_CODE_LENGTH + 4}
        onSubmitEditing={() => handleJoin()}
      />
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
      <Button title={s.joinGroup} onPress={() => handleJoin()} loading={isJoining} />
      {/* Scanning joins straight away: pointing the camera at a friend's code is the decision. */}
      <ScanInviteButton
        style={local.scan}
        onCode={(code) => {
          setInviteCode(code);
          void handleJoin(code);
        }}
      />
    </Card>
  );
}

const local = StyleSheet.create({
  scan: { marginTop: 10 },
});
