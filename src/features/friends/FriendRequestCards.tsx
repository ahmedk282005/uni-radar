import { FriendRequestCard } from "./FriendRequestCard";
import { useMyFriends } from "./MyFriendsProvider";

// "Jonas wants to be friends" on the radar (#97), so a request is noticed without opening the
// Groups tab. Nothing when no request waits.
export function FriendRequestCards() {
  const { incoming } = useMyFriends();
  return (
    <>
      {incoming.map((request) => (
        <FriendRequestCard key={request.personId} request={request} />
      ))}
    </>
  );
}
