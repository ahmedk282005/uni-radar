// Profile photos (#321): where a person's photo lives and how a phone asks for it. Pure, so it's
// unit-tested; the server calls are in photos-api.ts.
import type { AvatarPhoto, AvatarPhotoLookup } from "@/components/ui/avatar-photo";

export const PHOTO_BUCKET = "avatars";

// One file per person, always the same name: the storage rules only allow exactly this one, so
// an account can never hold more than one photo.
export function photoPath(userId: string): string {
  return `${userId}/photo.jpg`;
}

// What people_photos() returns: who (among the people you see) has a photo, and since when.
export type PhotoRow = { user_id: string; updated_at: string };

export type PhotoVersions = ReadonlyMap<string, string>;

export function photoVersions(rows: readonly PhotoRow[]): PhotoVersions {
  return new Map(rows.map((row) => [row.user_id, row.updated_at]));
}

// The download address for a photo that is only shown to signed-in people who may see it. The
// version in the query string changes with every new photo, so no cache in between (the phone's,
// or the server's) can hand out the old one.
export function photoUrl(apiUrl: string, userId: string, version: string): string {
  return `${apiUrl}/storage/v1/object/authenticated/${PHOTO_BUCKET}/${photoPath(userId)}?v=${encodeURIComponent(version)}`;
}

export function photoLookup(
  versions: PhotoVersions,
  connection: { apiUrl: string; publishableKey: string; accessToken: string } | null,
): AvatarPhotoLookup {
  if (connection === null || versions.size === 0) {
    return () => null;
  }
  const headers = { apikey: connection.publishableKey, Authorization: `Bearer ${connection.accessToken}` };
  // One object per person, so the image views don't reload on every render.
  const cache = new Map<string, AvatarPhoto>();
  return (userId) => {
    const version = versions.get(userId);
    if (version === undefined) {
      return null;
    }
    let photo = cache.get(userId);
    if (photo === undefined) {
      photo = { uri: photoUrl(connection.apiUrl, userId, version), headers, cacheKey: `photo-${userId}-${version}` };
      cache.set(userId, photo);
    }
    return photo;
  };
}

// Two answers from the server mean the same photos: then nothing on screen needs to change.
export function sameVersions(a: PhotoVersions, b: PhotoVersions): boolean {
  if (a.size !== b.size) {
    return false;
  }
  for (const [userId, version] of a) {
    if (b.get(userId) !== version) {
      return false;
    }
  }
  return true;
}
