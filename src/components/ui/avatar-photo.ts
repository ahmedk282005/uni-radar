import { createContext, useContext } from "react";

// Profile photos (#321) for <Avatar>. The shared UI doesn't talk to the server: whoever knows the
// photos (features/photos/PeoplePhotosProvider) puts a lookup in this context, and every Avatar in
// the app asks it by user id. No provider, or no photo for that person: the initials circle.

export type AvatarPhoto = {
  uri: string;
  // The photo is private: the request carries the signed-in person's token, and the server
  // decides (its storage rules) whether they may see it.
  headers: Record<string, string>;
  // Same person + same version of their photo = the copy already on the phone; a new photo gets
  // a new key, so it's downloaded once.
  cacheKey: string;
};

export type AvatarPhotoLookup = (userId: string) => AvatarPhoto | null;

const noPhotos: AvatarPhotoLookup = () => null;

export const AvatarPhotoContext = createContext<AvatarPhotoLookup>(noPhotos);

export function useAvatarPhoto(userId: string): AvatarPhoto | null {
  return useContext(AvatarPhotoContext)(userId);
}
