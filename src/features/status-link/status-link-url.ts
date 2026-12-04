export type LinkStatus = "at_uni" | "not_at_uni";

// The address an Apple Shortcuts automation opens (supabase/functions/status-link).
export function statusLinkUrl(supabaseUrl: string, token: string, status: LinkStatus): string {
  const base = supabaseUrl.replace(/\/+$/, "");
  return `${base}/functions/v1/status-link?token=${encodeURIComponent(token)}&status=${status}`;
}
