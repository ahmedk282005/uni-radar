// Gives supabase-js a browser-style `localStorage` backed by SQLite, so the login
// session survives app restarts. Must run before createClient below.
import "@/lib/install-local-storage";

import { createClient, type Session } from "@supabase/supabase-js";
import { AppState } from "react-native";

// Expo copies EXPO_PUBLIC_ variables from .env into the app at build time. They must be
// written out literally like this (not process.env[name]) or Expo can't find them.
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Missing Supabase settings. Copy .env.example to .env, fill in both values, then restart `npx expo start`.",
  );
}

// For the few requests that don't go through the client: profile photos are loaded by the image
// view itself (expo-image), with the same address and key plus the signed-in person's token.
export const SUPABASE_URL: string = supabaseUrl;
export const SUPABASE_PUBLISHABLE_KEY: string = supabasePublishableKey;

// supabase-js's own default name for the stored login (sb-<project ref>-auth-token), spelled
// out so readStoredSession below reads the same entry. Changing it would sign everyone out.
const AUTH_STORAGE_KEY = `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;

// The only Supabase client in the app — import it from here, never create a second one.
export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: localStorage,
    storageKey: AUTH_STORAGE_KEY,
    autoRefreshToken: true,
    persistSession: true,
    // Only websites receive a session through the URL after a login redirect.
    detectSessionInUrl: false,
    // Email links (reset password, confirm email) carry a one-time code instead of a login. The
    // code only works together with a secret this phone keeps from the moment it asked for the
    // email, so another app that catches the uniradar:// link, or anyone who sees the link, can't
    // sign in with it (#291). The screens exchange it in auth-api.ts.
    flowType: "pkce",
  },
});

// On a phone the token-refresh timer would keep running in the background and waste
// battery, so it only runs while the app is in the foreground.
AppState.addEventListener("change", (state) => {
  if (state === "active") {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});

// The login stored on the phone, even if its access token has expired. When the app starts
// offline with an expired token, supabase-js reports "no session" but keeps it stored and
// restores it as soon as the server is reachable again; this lets the app keep the person
// signed in meanwhile instead of showing the sign-in screen.
export function readStoredSession(): Session | null {
  const stored = localStorage.getItem(AUTH_STORAGE_KEY);
  if (stored === null) {
    return null;
  }
  try {
    const session = JSON.parse(stored) as Partial<Session>;
    return session.refresh_token && session.user ? (session as Session) : null;
  } catch {
    return null;
  }
}
