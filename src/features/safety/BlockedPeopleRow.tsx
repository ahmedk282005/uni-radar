import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";

import { fetchBlockedPeople, unblockPerson, type BlockedPerson } from "./safety-api";
import { safetyStrings } from "./strings";

// Settings → "Blocked people" (#173): who you blocked, with Unblock. Loaded when opened.
export function BlockedPeopleRow() {
  const s = useStrings(safetyStrings);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <View style={styles.row}>
      <Button title={s.blockedPeople} variant="secondary" onPress={() => setIsOpen(true)} style={styles.button} />
      {isOpen && <BlockedPeopleSheet onClose={() => setIsOpen(false)} />}
    </View>
  );
}

function BlockedPeopleSheet({ onClose }: { onClose: () => void }) {
  const s = useStrings(safetyStrings);
  const common = useStrings(commonStrings);
  const [people, setPeople] = useState<BlockedPerson[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  function load() {
    setError(null);
    fetchBlockedPeople()
      .then(setPeople)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : s.loadBlockedError));
  }

  // Loads once when the sheet opens.
  useEffect(() => {
    fetchBlockedPeople()
      .then(setPeople)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : strings(safetyStrings).loadBlockedError));
  }, []);

  async function unblock(person: BlockedPerson) {
    setBusyId(person.id);
    try {
      await unblockPerson(person.id);
      haptic("success");
      setPeople((current) => (current ?? []).filter((p) => p.id !== person.id));
    } catch (e) {
      haptic("error");
      setError(e instanceof Error ? e.message : common.somethingWentWrong);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Sheet isOpen onClose={onClose} title={s.blockedPeople}>
      {error !== null && (
        <View style={styles.errorRow}>
          <AppText variant="caption" tone="danger" style={styles.flex}>
            {error}
          </AppText>
          <Button title={common.retry} variant="plain" onPress={load} />
        </View>
      )}
      {people !== null && people.length === 0 && <AppText tone="muted">{s.noBlockedPeople}</AppText>}
      {people?.map((person) => (
        <View key={person.id} style={styles.person}>
          <AppText variant="bodyStrong" numberOfLines={1} style={styles.flex}>
            {person.name}
          </AppText>
          <Button
            title={s.unblock}
            variant="secondary"
            onPress={() => unblock(person)}
            loading={busyId === person.id}
            accessibilityLabel={s.unblockLabel(person.name)}
          />
        </View>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { padding: 16 },
  button: { alignSelf: "flex-start" },
  person: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 },
  errorRow: { flexDirection: "row", alignItems: "center" },
  flex: { flex: 1 },
});
