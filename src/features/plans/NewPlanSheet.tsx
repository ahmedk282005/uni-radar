import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import type { Group } from "@/features/groups/types";

import { PLAN_IDEAS, START_OPTIONS, startTime } from "./plan-display";
import { createPlan, MAX_PLAN_TITLE_LENGTH } from "./plans-api";

type NewPlanSheetProps = {
  isOpen: boolean;
  onClose: () => void;
  groups: Group[];
  // The group filtered on the radar, if any: the plan goes there unless changed.
  initialGroupId: number;
  // A title picked from the radar's quick ideas, if any.
  initialTitle: string;
  onPosted: () => Promise<void>;
};

// What, when, and for which group. Every plan belongs to one group, so nobody sees the names of
// people they don't share a group with.
export function NewPlanSheet({ isOpen, onClose, groups, initialGroupId, initialTitle, onPosted }: NewPlanSheetProps) {
  const [title, setTitle] = useState(initialTitle);
  const [minutes, setMinutes] = useState<number>(0);
  const [groupId, setGroupId] = useState(initialGroupId);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePost() {
    setIsPosting(true);
    setError(null);
    try {
      await createPlan(groupId, title, startTime(new Date(), minutes));
      await onPosted();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't post the plan.");
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <Sheet isOpen={isOpen} onClose={onClose} title="Plan something" subtitle="Your group sees it and can say if they're in.">
      <AppText variant="heading">What?</AppText>
      <View style={styles.wrap}>
        {PLAN_IDEAS.map((idea) => (
          <Chip key={idea} label={idea} isSelected={title === idea} onPress={() => setTitle(idea)} />
        ))}
      </View>
      <TextField
        value={title}
        onChangeText={setTitle}
        placeholder="Or type your own, e.g. Table tennis"
        maxLength={MAX_PLAN_TITLE_LENGTH}
        accessibilityLabel="What's the plan?"
      />

      <AppText variant="heading" style={styles.heading}>
        When?
      </AppText>
      <View style={styles.wrap}>
        {START_OPTIONS.map((option) => (
          <Chip
            key={option.label}
            label={option.label}
            isSelected={minutes === option.minutes}
            onPress={() => setMinutes(option.minutes)}
          />
        ))}
      </View>

      {groups.length > 1 && (
        <>
          <AppText variant="heading" style={styles.heading}>
            For which group?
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
        title="Post plan"
        onPress={handlePost}
        loading={isPosting}
        disabled={title.trim() === ""}
        style={styles.post}
      />
      <AppText variant="caption">Gone for everyone an hour after its time.</AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  heading: { marginTop: 8 },
  post: { marginTop: 8 },
});
