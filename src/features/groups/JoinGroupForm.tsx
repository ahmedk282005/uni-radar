import { useState } from "react";
import { ActivityIndicator, Button, Text, TextInput, View } from "react-native";

import { formStyles as styles } from "./form-styles";
import { joinGroup } from "./groups-api";
import { INVITE_CODE_LENGTH, validateInviteCode } from "./invite-code";
import type { Group } from "./types";

export function JoinGroupForm({ onJoined }: { onJoined: (group: Group) => void }) {
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  async function handleJoin() {
    const inputError = validateInviteCode(inviteCode);
    if (inputError !== null) {
      setError(inputError);
      return;
    }
    setError(null);
    setIsJoining(true);
    try {
      const group = await joinGroup(inviteCode);
      setInviteCode("");
      onJoined(group);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsJoining(false);
    }
  }

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Join with a code</Text>
      <TextInput
        style={styles.input}
        placeholder="Invite code, e.g. K7QX3M"
        value={inviteCode}
        onChangeText={setInviteCode}
        autoCapitalize="characters"
        autoCorrect={false}
        // A little room for spaces/dashes pasted from a chat; they are removed anyway.
        maxLength={INVITE_CODE_LENGTH + 4}
        onSubmitEditing={handleJoin}
      />
      {error !== null && <Text style={styles.error}>{error}</Text>}
      <Button title="Join group" onPress={handleJoin} disabled={isJoining} />
      {isJoining && <ActivityIndicator style={styles.spinner} />}
    </View>
  );
}
