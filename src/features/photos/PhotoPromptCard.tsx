import { useState } from "react";

import { InfoCard } from "@/components/ui/InfoCard";
import { useOneAtATime } from "@/components/ui/OneAtATime";
import { useStrings } from "@/lib/i18n/strings";

import { usePeoplePhotos } from "./PeoplePhotosProvider";
import { hasSeenPhotoPrompt, markPhotoPromptSeen, shouldShowPhotoPrompt } from "./photo-prompt";
import { PhotoSheet } from "./PhotoSheet";
import { photoStrings } from "./strings";

type PhotoPromptCardProps = {
  userId: string;
  // For the initials in the sheet's preview.
  name: string;
  // Has friends or groups, i.e. someone who would see the photo.
  hasPeople: boolean;
};

// On the radar, once: "Add a photo of yourself?" (#321). Photos are optional (owner, Dec 11);
// most people never open Settings, so without this nobody would find the feature. Either button
// ends the suggestion for good; Settings → Profile → Photo stays.
export function PhotoPromptCard({ userId, name, hasPeople }: PhotoPromptCardProps) {
  const s = useStrings(photoStrings);
  const { myPhotoVersion, isLoaded } = usePeoplePhotos();
  const [alreadySeen, setAlreadySeen] = useState(() => hasSeenPhotoPrompt(userId));
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const wantsToShow = shouldShowPhotoPrompt({ isLoaded, hasPhoto: myPhotoVersion !== null, hasPeople, alreadySeen });
  // One prompt at a time on the radar (#300).
  const mayShow = useOneAtATime("photo", wantsToShow);

  function done() {
    markPhotoPromptSeen(userId);
    setAlreadySeen(true);
  }

  return (
    <>
      {mayShow && (
        <InfoCard
          title={s.promptTitle}
          text={s.promptText}
          primary={{
            label: s.promptAdd,
            onPress: () => {
              setIsSheetOpen(true);
              done();
            },
          }}
          secondary={{ label: s.notNow, onPress: done }}
        />
      )}
      {/* Stays open after the card itself is gone. */}
      {isSheetOpen && <PhotoSheet userId={userId} name={name} onClose={() => setIsSheetOpen(false)} />}
    </>
  );
}
