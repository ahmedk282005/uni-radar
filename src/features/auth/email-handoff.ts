// Carries the email typed on the sign-in screen over to "Forgot password?", in memory only:
// as a route parameter it would sit in the web version's address bar and browser history.
let pendingEmail = "";

export function handOverEmail(email: string): void {
  pendingEmail = email.trim();
}

// Returns it once; a later visit starts empty.
export function takeHandedOverEmail(): string {
  const email = pendingEmail;
  pendingEmail = "";
  return email;
}
