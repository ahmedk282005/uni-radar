import { reportMail } from "./report-mail";

const base = {
  id: 7,
  kind: "person" as const,
  reason: "offensive",
  details: "his note",
  shown_text: "Bob · rude note",
  reported_user_id: "u-bob",
  reported_plan_id: null,
  reporter_id: "u-alice",
  created_at: "2026-12-10T10:00:00Z",
};

describe("reportMail", () => {
  it("says what was reported, why, and the ids to act on", () => {
    const mail = reportMail(base);
    expect(mail.subject).toBe("Campus Radar report #7: Offensive name or note");
    expect(mail.text).toContain("Someone reported a person");
    expect(mail.text).toContain("What they saw: Bob · rude note");
    expect(mail.text).toContain("Their words: his note");
    expect(mail.text).toContain("Reported account: u-bob");
    expect(mail.text).toContain("Reported by account: u-alice");
  });

  it("handles plans, missing words and deleted accounts", () => {
    const mail = reportMail({ ...base, kind: "plan", reason: "spam", details: null, reported_user_id: null, reported_plan_id: 3, reporter_id: null });
    expect(mail.text).toContain("Someone reported a plan");
    expect(mail.text).toContain("Plan id: 3");
    expect(mail.text).toContain("Their words: (none)");
    expect(mail.text).toContain("Reported by account: (deleted)");
  });
});
