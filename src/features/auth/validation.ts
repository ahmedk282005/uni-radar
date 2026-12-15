import { strings } from "@/lib/i18n/strings";

import { authStrings } from "./strings";

// Checked on the phone before anything is sent: instant feedback for typos.
// The server still enforces its own rules — these are a convenience, not security.

// For new and changed passwords only (owner, Dec 11; NIST SP 800-63B-4 asks for 15 when the
// password is the only factor, so 12 plus the leaked-password check is a middle ground that
// phones can still type). Must match minimum_password_length in supabase/config.jsonc and the
// dashboard. Signing in never checks the length, so older, shorter passwords keep working.
export const MIN_PASSWORD_LENGTH = 12;
// Same limit as the check constraint on profiles.display_name in the database.
export const MAX_DISPLAY_NAME_LENGTH = 40;

// Each function returns a message to show, or null when the value is fine.

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (trimmed === "") {
    return strings(authStrings).enterEmail;
  }
  // Deliberately loose (something@something.something): Supabase does the real check.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return strings(authStrings).notAnEmail;
  }
  return null;
}

// For a new password (sign-up, reset).
export function validatePassword(password: string): string | null {
  // Not trimmed: spaces are allowed in passwords.
  if (password.length < MIN_PASSWORD_LENGTH) {
    return strings(authStrings).passwordTooShort(MIN_PASSWORD_LENGTH);
  }
  return null;
}

// For signing in: any existing password, however short, as long as something was typed.
export function validateCurrentPassword(password: string): string | null {
  if (password === "") {
    return strings(authStrings).enterPassword;
  }
  return null;
}

export function validateDisplayName(displayName: string): string | null {
  const trimmed = displayName.trim();
  if (trimmed === "") {
    return strings(authStrings).enterName;
  }
  if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
    return strings(authStrings).nameTooLong(MAX_DISPLAY_NAME_LENGTH);
  }
  return null;
}
