// When the app tells the server it was opened (#175). Pure logic, so it can be tested.

// The day on the phone, e.g. "2026-12-09". Only decides whether to ask again: the server stamps
// its own (German) date, so a wrong phone clock can't change what's counted.
export function localDayKey(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export type NotedOpen = { userId: string; day: string };

// Once per account and day while the app runs. The server would ignore a second call anyway; this
// only saves the request.
export function shouldNoteOpen(lastNoted: NotedOpen | null, userId: string, now: Date): boolean {
  return lastNoted === null || lastNoted.userId !== userId || lastNoted.day !== localDayKey(now);
}
