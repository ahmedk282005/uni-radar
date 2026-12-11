// Right after someone reports a person or a plan (#173), the app calls this so the report also
// lands in the app mailbox (owner's pick, Dec 10), not only in the database.
//   POST /functions/v1/report-email  {"reportId": 123}  (signed in; the app's login token)
// claim_report_email hands each report out once, only to its reporter, within 10 minutes.
// Secrets (Supabase → Edge Functions → Secrets): REPORT_SMTP_USER (the Gmail address),
// REPORT_SMTP_PASSWORD (a Gmail app password), REPORT_EMAIL_TO (optional, defaults to the user).
import { adminClient, callerId } from "../_shared/admin-client.ts";
import { preflight, reply } from "../_shared/http.ts";
import { type ReportForMail, reportMail } from "../_shared/report-mail.ts";
import { sendMail } from "../_shared/smtp.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return preflight();
  }
  if (request.method !== "POST") {
    return reply(405, { error: "Use POST." });
  }
  const admin = adminClient();
  const userId = await callerId(admin, request);
  if (userId === null) {
    return reply(401, { error: "Not signed in." });
  }
  let reportId: unknown;
  try {
    reportId = ((await request.json()) as { reportId?: unknown }).reportId;
  } catch {
    reportId = undefined;
  }
  if (typeof reportId !== "number" || !Number.isSafeInteger(reportId)) {
    return reply(400, { error: "Send the report's id." });
  }

  const user = Deno.env.get("REPORT_SMTP_USER");
  const password = Deno.env.get("REPORT_SMTP_PASSWORD");
  if (!user || !password) {
    // The report is saved either way; it just isn't emailed until the secrets are set.
    console.error("report-email: REPORT_SMTP_USER / REPORT_SMTP_PASSWORD not set");
    return reply(200, { sent: 0 });
  }

  const { data, error } = await admin.rpc("claim_report_email", { report: reportId, caller: userId });
  if (error) {
    console.error("report-email: claim failed:", error.message);
    return reply(500, { error: "Couldn't send." });
  }
  const report = (data as ReportForMail[])[0];
  if (report === undefined) {
    return reply(200, { sent: 0 });
  }

  try {
    const { subject, text } = reportMail(report);
    await sendMail(
      { host: "smtp.gmail.com", port: 465, user, password },
      { from: user, to: Deno.env.get("REPORT_EMAIL_TO") || user, subject, text },
    );
    return reply(200, { sent: 1 });
  } catch (e) {
    console.error("report-email failed:", e instanceof Error ? e.message : e);
    return reply(502, { error: "Couldn't send." });
  }
});
