// "09:05" in the phone's local time zone. Written by hand instead of toLocaleTimeString()
// so the output is identical on every device and in tests.
export function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
  );
}

// "17:42" for today, "18.11. 17:42" for an earlier day.
export function formatDayTime(at: Date, now: Date): string {
  if (isSameDay(at, now)) {
    return formatTime(at);
  }
  // Months are 0-based in JavaScript.
  return `${at.getDate()}.${at.getMonth() + 1}. ${formatTime(at)}`;
}
