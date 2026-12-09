import { strings } from "@/lib/i18n/strings";
import { withTimeout } from "@/lib/with-timeout";

import { sha1Hex } from "./sha1";
import { authStrings } from "./strings";

// Leaked-password check with the free Have I Been Pwned "Pwned Passwords" service. Supabase
// has this built in, but only on its paid plan, so the app asks the service itself when a
// password is chosen (sign-up, new password).
//
// Privacy: the password never leaves the phone. Only the first 5 characters of its SHA-1 hash
// are sent ("k-anonymity"); the service answers with every leaked hash that starts with them
// (hundreds), and the phone looks for the rest of the hash in that list.
const RANGE_URL = "https://api.pwnedpasswords.com/range/";

// Pure part, unit-tested: is `suffix` in the service's answer (lines "SUFFIX:COUNT")?
export function isSuffixListed(rangeResponse: string, suffix: string): boolean {
  return rangeResponse.split("\n").some((line) => {
    const [lineSuffix, count = "0"] = line.trim().split(":");
    // Padding entries (count 0) aren't real leaks.
    return lineSuffix.toUpperCase() === suffix && Number(count) > 0;
  });
}

// true = this password is in known data leaks. Fails open (false) when the service can't be
// reached: an outage there must not stop anyone from creating an account.
export async function isPasswordLeaked(password: string): Promise<boolean> {
  const hash = sha1Hex(password);
  const prefix = hash.slice(0, 5);
  try {
    const response = await withTimeout(fetch(RANGE_URL + prefix), 5000, "timeout");
    if (!response.ok) {
      return false;
    }
    return isSuffixListed(await response.text(), hash.slice(5));
  } catch {
    return false;
  }
}

export function leakedPasswordMessage(): string {
  return strings(authStrings).passwordPwned;
}
