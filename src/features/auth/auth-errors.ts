import { commonStrings } from "@/lib/i18n/common-strings";
import { strings } from "@/lib/i18n/strings";

import { authStrings } from "./strings";

// Turns Supabase Auth error codes into messages a user can act on.
// Kept separate from auth-api.ts so it can be unit-tested without a Supabase client.
export function getAuthErrorMessage(code: string | undefined): string {
  const s = strings(authStrings);
  switch (code) {
    case "invalid_credentials":
      return s.wrongCredentials;
    case "user_already_exists":
    case "email_exists":
      return s.accountExists;
    case "weak_password":
      return s.weakPassword;
    case "email_address_invalid":
      return s.emailNotAccepted;
    case "over_request_rate_limit":
      return s.tooManyAttempts;
    case "over_email_send_rate_limit":
      return s.tooManyEmails;
    case "same_password":
      return s.samePassword;
    case "otp_expired":
    case "session_expired":
    case "session_not_found":
      return s.linkExpired;
    case "email_not_confirmed":
      return s.confirmFirst;
    case "signup_disabled":
      return s.signupDisabled;
    default:
      // Includes network problems, which have no code.
      return strings(commonStrings).tryAgainConnection;
  }
}
