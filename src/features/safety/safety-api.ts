import { strings } from "@/lib/i18n/strings";
import { supabase } from "@/lib/supabase";

import { safetyStrings } from "./strings";

export type ReportReason = "offensive" | "harassment" | "spam" | "other";
export const REPORT_REASONS: readonly ReportReason[] = ["offensive", "harassment", "spam", "other"];
export const MAX_REPORT_DETAILS = 500;

export type ReportTarget = { kind: "person"; id: string; name: string } | { kind: "plan"; id: number; title: string };

export type BlockedPerson = { id: string; name: string };

function reportErrorMessage(code: string | undefined): string {
  return code === "UR429" ? strings(safetyStrings).tooManyReports : strings(safetyStrings).reportError;
}

// Saves the report, then asks the server to email it to the app mailbox (owner's pick, Dec 10).
// The email isn't awaited: the report is stored either way.
export async function sendReport(target: ReportTarget, reason: ReportReason, details: string): Promise<void> {
  const trimmed = details.trim() === "" ? null : details.trim();
  const { data, error } =
    target.kind === "person"
      ? await supabase.rpc("report_person", { person: target.id, reason, details: trimmed })
      : await supabase.rpc("report_plan", { plan: target.id, reason, details: trimmed });
  if (error) {
    throw new Error(reportErrorMessage(error.code));
  }
  if (typeof data === "number") {
    void supabase.functions.invoke("report-email", { method: "POST", body: { reportId: data } });
  }
}

export async function blockPerson(personId: string): Promise<void> {
  const { error } = await supabase.rpc("block_person", { person: personId });
  if (error) {
    throw new Error(strings(safetyStrings).blockError);
  }
}

export async function unblockPerson(personId: string): Promise<void> {
  const { error } = await supabase.rpc("unblock_person", { person: personId });
  if (error) {
    throw new Error(strings(safetyStrings).blockError);
  }
}

export async function fetchBlockedPeople(): Promise<BlockedPerson[]> {
  const { data, error } = await supabase.rpc("my_blocked_people");
  if (error) {
    throw new Error(strings(safetyStrings).loadBlockedError);
  }
  return ((data ?? []) as { person_id: string; display_name: string }[]).map((row) => ({
    id: row.person_id,
    name: row.display_name,
  }));
}
