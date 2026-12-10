// The email the app mailbox gets for a report (#173). No imports, so Jest tests it like
// messages.ts. Written for the owner, who acts on it in the Supabase dashboard.

export type ReportForMail = {
  id: number;
  kind: "person" | "plan";
  reason: string;
  details: string | null;
  shown_text: string;
  reported_user_id: string | null;
  reported_plan_id: number | null;
  reporter_id: string | null;
  created_at: string;
};

const REASONS: Record<string, string> = {
  offensive: "Offensive name or note",
  harassment: "Harassment",
  spam: "Spam",
  other: "Something else",
};

export function reportMail(report: ReportForMail): { subject: string; text: string } {
  const reason = REASONS[report.reason] ?? report.reason;
  const what = report.kind === "plan" ? "a plan" : "a person";
  const lines = [
    `Someone reported ${what} in Campus Radar.`,
    "",
    `Reason: ${reason}`,
    `What they saw: ${report.shown_text || "(empty)"}`,
    `Their words: ${report.details ?? "(none)"}`,
    "",
    `Report id: ${report.id}`,
    report.kind === "plan" ? `Plan id: ${report.reported_plan_id ?? "(deleted)"}` : `Reported account: ${report.reported_user_id ?? "(deleted)"}`,
    `Reported by account: ${report.reporter_id ?? "(deleted)"}`,
    `Time: ${report.created_at}`,
    "",
    "What to do (docs/OPERATIONS.md, \"Reports\"): look at it within a day. Ask the person to change",
    "a name or note, delete a plan, or delete an account that breaks the rules.",
    "The report is deleted automatically after 90 days.",
  ];
  return { subject: `Campus Radar report #${report.id}: ${reason}`, text: lines.join("\n") };
}
