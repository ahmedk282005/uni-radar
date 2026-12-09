// The web version (only run locally for visual checks) can't schedule notifications: the
// reminder rows are hidden there and these do nothing.
export const REMINDERS_SUPPORTED = false;

export type ReminderPermission = "granted" | "blocked";

export async function reminderPermission(): Promise<ReminderPermission> {
  return "blocked";
}

export async function askReminderPermission(): Promise<ReminderPermission> {
  return "blocked";
}

export async function rescheduleReminders(_isSignedIn: boolean): Promise<void> {}
