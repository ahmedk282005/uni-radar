// "Download my data" (#162): turns what export_my_data() returns into the file people get.
// Pure, so it's unit-tested; reading the server and saving the file live elsewhere.

// The database hands keys back in its own order (shortest first). People open this file in a
// text editor, so it's written top to bottom in the order they'd look for things: who you are,
// what you shared, your people, then the technical bits. Keys the app doesn't know yet (a newer
// database) are kept, at the end.
const KEY_ORDER = [
  "format",
  "format_version",
  "exported_at",
  "account",
  "profile",
  "presence",
  "everyone_avatar",
  "groups",
  "friends",
  "friend_code_created_at",
  "plans_created",
  "plan_answers",
  "arrival_alerts_you_follow",
  "arrival_alerts_following_you",
  "arrival_alert_blocks",
  "last_arrival",
  "pings_sent",
  "pings_received",
  "events_going",
  "feedback",
  "status_link",
  "push_tokens",
  "friend_request_notifications_sent",
  "failed_invite_code_attempts",
  // Last on purpose: the photo itself is a long line of letters (#321).
  "profile_photo",
] as const;

export type DataExport = Record<string, unknown>;

export function orderExport(data: DataExport): DataExport {
  const ordered: DataExport = {};
  for (const key of KEY_ORDER) {
    if (key in data) {
      ordered[key] = data[key];
    }
  }
  for (const key of Object.keys(data)) {
    if (!(key in ordered)) {
      ordered[key] = data[key];
    }
  }
  return ordered;
}

// The profile photo (#321) is a file in Storage, not a database row, so the app adds it: the
// photo itself as a data address (paste the "image" line into a browser's address bar to see
// it), or null when there is none.
export function withProfilePhoto(data: DataExport, photo: { updatedAt: string | null; dataUri: string } | null): DataExport {
  return {
    ...data,
    profile_photo:
      photo === null
        ? null
        : {
            updated_at: photo.updatedAt,
            seen_by: "Your groups and accepted friends (not people in Everyone, not people you blocked or who blocked you)",
            how_to_view: "Copy the image line (from data: to the end) into a web browser's address bar.",
            image: photo.dataUri,
          },
  };
}

// Indented, so it can be read without a JSON tool, and ending in a newline like any text file.
export function exportFileText(data: DataExport): string {
  return `${JSON.stringify(orderExport(data), null, 2)}\n`;
}

// "campus-radar-data-2026-12-09.json", in the phone's own calendar day (not UTC), so a file made
// shortly after midnight carries the date people expect.
export function exportFileName(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `campus-radar-data-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

// A JSON object from the server, or null for anything else (an empty or malformed answer).
export function asDataExport(value: unknown): DataExport | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  return value as DataExport;
}
