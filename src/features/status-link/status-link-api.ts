import "expo-sqlite/localStorage/install";

import { supabase } from "@/lib/supabase";

// The token is only shown once by the server (it keeps a hash). Kept on this device so the
// setup screen can show the links again; removed on sign-out and when the links are turned off.
const TOKEN_KEY = "uni-radar.status-link-token";

export async function createStatusLinkToken(userId: string): Promise<string> {
  const { data, error } = await supabase.rpc("create_status_link_token");
  if (error || typeof data !== "string") {
    throw new Error("Couldn't make your links. Check your connection and try again.");
  }
  localStorage.setItem(TOKEN_KEY, `${userId}:${data}`);
  return data;
}

// When the current links were made, or null if there are none (also: made on another device).
export async function fetchStatusLinkCreatedAt(): Promise<Date | null> {
  const { data, error } = await supabase.rpc("my_status_link_created_at");
  if (error) {
    throw new Error("Couldn't check your links. Check your connection and try again.");
  }
  return typeof data === "string" ? new Date(data) : null;
}

export async function deleteStatusLinkToken(): Promise<void> {
  const { error } = await supabase.rpc("delete_status_link_token");
  if (error) {
    throw new Error("Couldn't turn off your links. Check your connection and try again.");
  }
  forgetStatusLinkToken();
}

// The token this device made for this user, if any.
export function storedStatusLinkToken(userId: string): string | null {
  const stored = localStorage.getItem(TOKEN_KEY);
  if (stored === null || !stored.startsWith(`${userId}:`)) {
    return null;
  }
  return stored.slice(userId.length + 1);
}

export function forgetStatusLinkToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}
