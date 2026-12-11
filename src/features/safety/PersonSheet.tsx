import { StyleSheet, View } from "react-native";

import { Avatar } from "@/components/ui/Avatar";
import { Sheet } from "@/components/ui/Sheet";
import { MemberFriendAction } from "@/features/friends/MemberFriendAction";

import { PersonSafetyButtons } from "./PersonSafetyButtons";

// Tapping someone on a group page: who it is, with Add friend (or where you stand already) and,
// smaller, Report and Block (#173).
export function PersonSheet({
  person,
  onClose,
  onBlocked,
}: {
  person: { id: string; name: string } | null;
  onClose: () => void;
  onBlocked: () => void;
}) {
  return (
    <Sheet isOpen={person !== null} onClose={onClose} title={person?.name ?? ""}>
      {person !== null && (
        <View style={styles.body}>
          <Avatar userId={person.id} name={person.name} size={56} />
          <MemberFriendAction id={person.id} name={person.name} />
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
