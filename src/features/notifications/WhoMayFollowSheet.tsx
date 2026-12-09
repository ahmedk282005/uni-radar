import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Divider } from "@/components/ui/Card";
import { Sheet } from "@/components/ui/Sheet";
import { Toggle } from "@/components/ui/Toggle";
import { strings, useStrings } from "@/lib/i18n/strings";
import { notificationStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { fetchSharingPeople, setBlocked, type SharingPerson } from "./arrival-alerts-api";

type WhoMayFollowSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
};

function personCaption(person: SharingPerson): string {
  if (person.isBlocked) {
    return strings(notificationStrings).cantFollow;
  }
  return person.isFollowing ? strings(notificationStrings).follows : strings(notificationStrings).canFollow;
}

// Settings → "Who may follow you" (#25, the owner's idea): everyone in your groups and your
// friends (#98), each with a switch. Off keeps that person from getting a notification when you arrive and ends their
// follow. They see the same as when your main switch is off, never that you chose them.
export function WhoMayFollowSheet({ isOpen, onClose, userId }: WhoMayFollowSheetProps) {
  const s = useStrings(notificationStrings);
  const { colors } = useTheme();
  const [people, setPeople] = useState<SharingPerson[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    fetchSharingPeople(userId)
      .then((result) => {
        setPeople(result);
        setError(null);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : strings(notificationStrings).couldNotLoad));
  }, [isOpen, userId]);

  async function handleChange(person: SharingPerson, mayFollow: boolean) {
    setBusyId(person.id);
    setError(null);
    try {
      await setBlocked(person.id, !mayFollow);
      setPeople((current) =>
        current === null
          ? current
          : current.map((p) =>
              p.id === person.id ? { ...p, isBlocked: !mayFollow, isFollowing: mayFollow && p.isFollowing } : p,
            ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : strings(notificationStrings).couldNotSave);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title={s.whoMayFollow}
      subtitle={s.whoMayFollowSubtitle}
    >
      {error !== null && (
        <AppText variant="caption" tone="danger" style={styles.error}>
          {error}
        </AppText>
      )}
      {people === null ? (
        error === null && <ActivityIndicator color={colors.primary} style={styles.loading} />
      ) : people.length === 0 ? (
        <AppText variant="caption">{s.noPeopleYet}</AppText>
      ) : (
        <View>
          {people.map((person, index) => (
            <View key={person.id}>
              {index > 0 && <Divider />}
              <View style={styles.row}>
                <Avatar userId={person.id} name={person.name} size={36} />
                <View style={styles.text}>
                  <AppText variant="bodyStrong" numberOfLines={1}>
                    {person.name}
                  </AppText>
                  <AppText variant="caption">{personCaption(person)}</AppText>
                </View>
                {busyId === person.id && <ActivityIndicator color={colors.primary} style={styles.spinner} />}
                <Toggle
                  value={!person.isBlocked}
                  onValueChange={(value) => handleChange(person, value)}
                  disabled={busyId !== null}
                  accessibilityLabel={s.mayFollowLabel(person.name)}
                />
              </View>
            </View>
          ))}
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10 },
  text: { flex: 1, gap: 2 },
  spinner: { marginRight: 4 },
  loading: { marginVertical: 24 },
  error: { marginBottom: 8 },
});
