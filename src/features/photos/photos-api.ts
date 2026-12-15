import { supabase } from "@/lib/supabase";

import { PHOTO_BUCKET, photoPath, type PhotoRow } from "./photos";

// Who among the people you see has a photo, and since when (#321). Strangers never show up: the
// database function only looks at your groups and friends (and leaves out blocks either way).
export async function fetchPeoplePhotos(): Promise<PhotoRow[]> {
  const { data, error } = await supabase.rpc("people_photos");
  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as PhotoRow[];
}

// Removes your photo from the server. Deleting a file has to go through Storage (a database
// delete would leave the file itself behind). Asking to remove a photo that isn't there is fine.
export async function removeMyPhoto(userId: string): Promise<void> {
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([photoPath(userId)]);
  if (error) {
    throw new Error(error.message);
  }
}

// Your own photo as a data address ("data:image/jpeg;base64,…"), for "Download my data": the
// file holds a copy of the photo itself, not just a note that there is one. null = no photo.
export async function downloadMyPhotoAsDataUri(userId: string): Promise<string | null> {
  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(photoPath(userId));
  if (error || data === null) {
    // "Not found" is the normal answer for everyone without a photo.
    if (error && !/not.?found|does not exist|404/i.test(`${error.message} ${errorStatus(error)}`)) {
      throw new Error(error.message);
    }
    return null;
  }
  return blobToDataUri(data);
}

function errorStatus(error: unknown): string {
  if (typeof error === "object" && error !== null && "status" in error) {
    return String((error as { status: unknown }).status);
  }
  return "";
}

function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Empty photo")));
    reader.onerror = () => reject(reader.error ?? new Error("Couldn't read the photo"));
    reader.readAsDataURL(blob);
  });
}
