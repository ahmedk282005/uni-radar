// Carries the email typed on the sign-in screen over to "Forgot password?" or "Confirm your
// email", in memory only: as a route parameter it would sit in the web version's address bar
// and browser history.
let pendingEmail = "";
// Why the check-inbox screen opens: right after signing up, or after signing in unconfirmed.
export type HandoffReason = "sign-up" | "sign-in";
let pendingReason: HandoffReason | null = null;

export function handOverEmail(email: string, reason: HandoffReason | null = null): void {
  pendingEmail = email.trim();
  pendingReason = reason;
}

// Returns it once; a later visit starts empty.
export function takeHandedOverEmail(): string {
  const email = pendingEmail;
  pendingEmail = "";
  return email;
}

export function takeHandedOverReason(): HandoffReason | null {
  const reason = pendingReason;
  pendingReason = null;
  return reason;
}
