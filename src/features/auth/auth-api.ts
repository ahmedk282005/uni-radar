import * as Linking from "expo-linking";

import { currentLanguage, strings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";
import { supabase } from "@/lib/supabase";

import { getAuthErrorMessage } from "./auth-errors";
import { isPasswordLeaked, leakedPasswordMessage } from "./pwned-password";
import { authStrings } from "./strings";

// supabase-js returns { data, error } instead of throwing. These wrappers throw an Error
// whose message can be shown to the user as-is, so screens just use try/catch
// (the same style as fetchMembers).
//
// None of them navigate: SessionProvider hears about the new session and the root
// layout switches screens by itself.

// "signed-in": the account works right away ("Confirm email" off, e.g. local development).
// "confirm-email": Supabase sent a confirmation link; nobody is signed in until it's opened.
export type SignUpResult = "signed-in" | "confirm-email";

export async function signUp(email: string, password: string, displayName: string): Promise<SignUpResult> {
  if (await isPasswordLeaked(password)) {
    throw new Error(leakedPasswordMessage());
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      // Ends up in auth.users.raw_user_meta_data, where the database trigger
      // (private.handle_new_user) reads it to create the profile.
      // The language is for the confirmation email below, which is written in it (#155).
      data: { display_name: displayName.trim(), language: currentLanguage() },
      emailRedirectTo: emailLinkRedirectUrl("confirm-email"),
    },
  });

  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
  return data.session === null ? "confirm-email" : "signed-in";
}

// Thrown by signIn when the password is right but the email hasn't been confirmed yet, so the
// sign-in screen can offer a new confirmation link instead of only showing a message.
export class EmailNotConfirmedError extends Error {}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    if (error.code === "email_not_confirmed") {
      throw new EmailNotConfirmedError(getAuthErrorMessage(error.code));
    }
    throw new Error(getAuthErrorMessage(error.code));
  }
}

// Sends the "confirm your email" link again. Like the reset request, Supabase answers the same
// whether or not an unconfirmed account exists for this address.
export async function resendConfirmationEmail(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: email.trim(),
    options: { emailRedirectTo: emailLinkRedirectUrl("confirm-email") },
  });
  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
}

// Signs in with the tokens from the confirmation link (the link itself confirmed the email).
export async function startConfirmedSession(accessToken: string, refreshToken: string): Promise<void> {
  const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
}

export async function signOut(): Promise<void> {
  // "local" signs out this phone only. The default ("global") would also sign the
  // user out on every other device.
  const { error } = await supabase.auth.signOut({ scope: "local" });

  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
}

// For code that runs outside React, like the background tasks, where useSession isn't
// available. Reads the session stored on the phone; null when no one is signed in.
//
// Throws when the stored session couldn't be refreshed (typically no network): that is not
// "signed out", and the caller should try again later instead of giving up.
export async function getSignedInUserId(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(strings(authStrings).couldNotCheckSignIn);
  }
  return data.session?.user.id ?? null;
}

// Where an email's link leads: the app itself (uniradar://reset-password,
// uniradar://confirm-email), on Android and iPhone. All of them must be in the Supabase
// project's Redirect URLs list, or Supabase sends people to the Site URL instead.
function emailLinkRedirectUrl(screen: "reset-password" | "confirm-email"): string {
  if (IS_WEB) {
    // Only the local web build (visual checks, http://localhost:8081) since the web version was
    // retired; its old GitHub Pages addresses now forward to the app (site/app/index.html).
    return `${window.location.origin}${process.env.EXPO_BASE_URL ?? ""}/${screen}`;
  }
  return Linking.createURL(screen);
}

// Sends the reset email. Says nothing about whether the account exists (Supabase answers the
// same either way), so nobody can use this to find out who has an account.
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: emailLinkRedirectUrl("reset-password"),
  });
  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
}

// Signs in with the tokens from the reset link, so the new password can be saved.
export async function startRecoverySession(accessToken: string, refreshToken: string): Promise<void> {
  const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
}

export async function setNewPassword(password: string): Promise<void> {
  if (await isPasswordLeaked(password)) {
    throw new Error(leakedPasswordMessage());
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
}
