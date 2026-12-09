import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import type { Group } from "@/features/groups/types";
import { useStrings } from "@/lib/i18n/strings";

import { planIdeas, START_OPTIONS, startTime } from "./plan-display";
import { createPlan, MAX_PLAN_TITLE_LENGTH } from "./plans-api";
import { planStrings } from "./strings";

type NewPlanSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  groups: Group[];
  // The group filtered on the radar, if any: the plan goes there unless changed.
  initialGroupId: number;
  // A title picked from the radar's quick ideas, if any.
  initialTitle: string;
  // One of START_OPTIONS; "Now" unless the sheet was opened for something later (lunch, #219).
  initialMinutes?: number;
  onPosted: () => Promise<void>;
};

// What, when, and for which group. Every plan belongs to one group, so nobody sees the names of
// people they don't share a group with.
export function NewPlanSheet({ isOpen, onClose, groups, initialGroupId, initialTitle, initialMinutes = 0, onPosted }: NewPlanSheetProps) {
  const [title, setTitle] = useState(initialTitle);
  const [minutes, setMinutes] = useState<number>(initialMinutes);
  const [groupId, setGroupId] = useState(initialGroupId);
  const [isPosting, setIsPosting] = useState(false);
  const s = useStrings(planStrings);
  const [error, setError] = useState<string | null>(null);

  async function handlePost() {
    setIsPosting(true);
    setError(null);
    try {
      await createPlan(groupId, title, startTime(new Date(), minutes));
      await onPosted();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : s.couldNotPost);
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title={s.planSomething} subtitle={s.planSubtitle}>
      <AppText variant="heading">{s.what}</AppText>
      <View style={styles.wrap}>
        {planIdeas().map((idea) => (
          <Chip key={idea} label={idea} isSelected={title === idea} onPress={() => setTitle(idea)} />
        ))}
      </View>
      <TextField
        value={title}
        onChangeText={setTitle}
        placeholder={s.ownIdea}
        maxLength={MAX_PLAN_TITLE_LENGTH}
        accessibilityLabel={s.whatsThePlan}
      />

      <AppText variant="heading" style={styles.heading}>
        {s.when}
      </AppText>
      <View style={styles.wrap}>
        {START_OPTIONS.map((option) => (
          <Chip
            key={option}
            label={s.startOption(option)}
            isSelected={minutes === option}
            onPress={() => setMinutes(option)}
          />
        ))}
      </View>

      {groups.length > 1 && (
        <>
          <AppText variant="heading" style={styles.heading}>
            {s.whichGroup}
          </AppText>
          <View style={styles.wrap}>
            {groups.map((group) => (
              <Chip
                key={group.id}
                label={group.name}
                isSelected={groupId === group.id}
                onPress={() => setGroupId(group.id)}
              />
            ))}
          </View>
        </>
      )}

      {error !== null && (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      )}
      <Button
        title={s.postPlan}
        onPress={handlePost}
        loading={isPosting}
        disabled={title.trim() === ""}
        style={styles.post}
      />
      <AppText variant="caption">{s.goneAfter}</AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  heading: { marginTop: 8 },
  post: { marginTop: 8 },
});
