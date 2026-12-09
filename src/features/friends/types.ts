// A mutual friend (#96, #97): you both accepted, so you see each other like people who share a
// group. Only names come from the friends functions; status lines are loaded separately.
export type Friend = {
  id: string;
  displayName: string;
  // When the request was accepted. null only for friendships made before that was stored.
  since: Date | null;
};

// An open request with a name and nothing else: no status, note or building until it's
// accepted. "outgoing" (you sent it) stays like this even after a "Not now", until it expires
// 14 days after it was sent, so nobody learns they were turned down.
export type FriendRequest = {
  personId: string;
  displayName: string;
  direction: "incoming" | "outgoing";
  sentAt: Date;
};

// What send_friend_request answers: "pending" = request sent (or already sent before),
// "accepted" = you're friends now (they had asked you too, or you already were).
export type SentRequest = {
  personId: string;
  displayName: string;
  status: "pending" | "accepted";
};
