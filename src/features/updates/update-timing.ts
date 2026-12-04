// Coming back from a permission dialog or the phone's settings also brings the app to the
// foreground; restarting it then would break that flow. A real "came back to the app" is longer.
export const MIN_AWAY_MS = 5 * 60 * 1000;
// Asking the update server on every return would be wasteful; fixes don't ship that often.
export const MIN_BETWEEN_CHECKS_MS = 30 * 60 * 1000;

export function shouldCheckForUpdate(awayForMs: number, sinceLastCheckMs: number): boolean {
  return awayForMs >= MIN_AWAY_MS && sinceLastCheckMs >= MIN_BETWEEN_CHECKS_MS;
}
