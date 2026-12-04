import * as Linking from "expo-linking";

import { IS_WEB } from "@/lib/platform";
import { supabase } from "@/lib/supabase";

import { getAuthErrorMessage } from "./auth-errors";

// supabase-js returns { data, error } instead of throwing. These wrappers throw an Error
// whose message can be shown to the user as-is, so screens just use try/catch
// (the same style as fetchMembers).
//
// None of them navigate: SessionProvider hears about the new session and the root
// layout switches screens by itself.

export async function signUp(email: string, password: string, displayName: string): Promise<void> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    // Ends up in auth.users.raw_user_meta_data, where the database trigger
    // (private.handle_new_user) reads it to create the profile.
    options: { data: { display_name: displayName.trim() } },
  });

  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
  // Only happens if "Confirm email" gets switched on in the dashboard again.
  if (data.session === null) {
    throw new Error("Account created. Please confirm your email, then sign in.");
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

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
    throw new Error("Couldn't check the sign-in (offline?)");
  }
  return data.session?.user.id ?? null;
}

// Where the password-reset email's link leads: the app itself on Android
// (uniradar://reset-password), the web version's page on iPhones. Both must be in the
// Supabase project's Redirect URLs list, or Supabase sends people to the Site URL instead.
export function passwordResetRedirectUrl(): string {
  if (IS_WEB) {
    // The web build lives under a base path (/uni-radar/app); empty in development.
    return `${window.location.origin}${process.env.EXPO_BASE_URL ?? ""}/reset-password`;
  }
  return Linking.createURL("reset-password");
}

// Sends the reset email. Says nothing about whether the account exists (Supabase answers the
// same either way), so nobody can use this to find out who has an account.
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: passwordResetRedirectUrl(),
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
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw new Error(getAuthErrorMessage(error.code));
  }
}
