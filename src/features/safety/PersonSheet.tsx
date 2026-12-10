import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Sheet } from "@/components/ui/Sheet";
import { useStrings } from "@/lib/i18n/strings";

import { PersonSafetyButtons } from "./PersonSafetyButtons";
import { safetyStrings } from "./strings";

// Tapping someone on a group page (#173): who it is, with Report and Block.
export function PersonSheet({
  person,
  onClose,
  onBlocked,
}: {
  person: { id: string; name: string } | null;
  onClose: () => void;
  onBlocked: () => void;
}) {
  const s = useStrings(safetyStrings);
  return (
    <Sheet isOpen={person !== null} onClose={onClose} title={person?.name ?? ""}>
      {person !== null && (
        <View style={styles.body}>
          <Avatar userId={person.id} name={person.name} size={56} />
          <AppText variant="caption" tone="muted">
            {s.reportOrBlock}
          </AppText>
          <PersonSafetyButtons
            id={person.id}
            name={person.name}
            onBlocked={() => {
              onBlocked();
              onClose();
            }}
          />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 8 },
});
