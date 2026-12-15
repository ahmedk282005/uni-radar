import { useEffect, useState } from "react";

import { Avatar } from "@/components/ui/Avatar";
import { SettingsRow } from "@/components/ui/SettingsRow";
import { fetchMyDisplayName } from "@/features/account/account-api";
import { useStrings } from "@/lib/i18n/strings";

import { usePeoplePhotos } from "./PeoplePhotosProvider";
import { PhotoSheet } from "./PhotoSheet";
import { photoStrings } from "./strings";

// Settings → Profile → "Photo" (#321), right under your name: your photo on the right (or
// "Add"), a tap opens the sheet to add, change or remove it.
export function PhotoRow({ userId }: { userId: string }) {
  const s = useStrings(photoStrings);
  const { myPhotoVersion } = usePeoplePhotos();
  const [isOpen, setIsOpen] = useState(false);
  // Only for the initials in the sheet's preview while there's no photo.
  const [name, setName] = useState("");

  useEffect(() => {
    let isCurrent = true;
    fetchMyDisplayName(userId)
      .then((value) => {
        if (isCurrent) setName(value);
      })
      // The name row shows its own error; here initials just fall back to "?".
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [userId]);

  const hasPhoto = myPhotoVersion !== null;
  return (
    <>
      <SettingsRow
        title={s.photo}
        value={hasPhoto ? <Avatar userId={userId} name={name} size={32} /> : s.add}
        onPress={() => setIsOpen(true)}
        accessibilityLabel={hasPhoto ? s.photo : `${s.photo}: ${s.add}`}
        accessibilityHint={s.sheetTitle}
      />
      {isOpen && <PhotoSheet userId={userId} name={name} onClose={() => setIsOpen(false)} />}
    </>
  );
}
