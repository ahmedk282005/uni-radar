import { INVITE_PAGE_URL, inviteCodeFromText } from "@/features/groups/invite-link";
import { setLanguageForTests } from "@/lib/i18n/strings";

import { planFromLink, planInviteLink, planInviteMessage } from "./plan-invite";
import type { Plan } from "./types";

// 12:30 in Hamburg on Dec 9. The link is always in UTC; the message uses the phone's clock, so
// the tests only check the minutes there.
const STARTS_AT = new Date(Date.UTC(2026, 11, 9, 11, 30));
const GROUP = { id: 1, name: "Mathe II", inviteCode: "ABC234" };

function makePlan(overrides: Partial<Plan> = {}): Plan {
  return { id: 7, groupId: 1, createdBy: "lena", title: "Mensa", startsAt: STARTS_AT, answers: [], ...overrides };
}

afterEach(() => setLanguageForTests("en"));

describe("planInviteLink", () => {
  it("is the group's invite page, with the plan after the #", () => {
    expect(planInviteLink(makePlan(), "abc234")).toBe(`${INVITE_PAGE_URL}?join=ABC234#plan=Mensa&at=2026-12-09T11:30Z`);
  });

  it("encodes the title, so spaces, & and # can't break the link", () => {
    const link = planInviteLink(makePlan({ title: "Kaffee & Kuchen #2" }), "ABC234");
    expect(link).toContain("#plan=Kaffee%20%26%20Kuchen%20%232&at=");
    expect(planFromLink(link)?.title).toBe("Kaffee & Kuchen #2");
  });
});

describe("planFromLink", () => {
  it("reads back what planInviteLink wrote", () => {
    const shared = planFromLink(planInviteLink(makePlan({ title: "Lernen in der Bib" }), "ABC234"));
    expect(shared).toEqual({ title: "Lernen in der Bib", startsAt: STARTS_AT });
  });

  it("leaves the invite code readable for older app versions and the scanner", () => {
    expect(inviteCodeFromText(planInviteLink(makePlan(), "ABC234"))).toBe("ABC234");
  });

  it("works on the app's own link the page passes on", () => {
    expect(planFromLink("uniradar://?join=ABC234#plan=Mensa&at=2026-12-09T11:30Z")).toEqual({
      title: "Mensa",
      startsAt: STARTS_AT,
    });
  });

  it("ignores a link without a plan or without a time", () => {
    expect(planFromLink(`${INVITE_PAGE_URL}?join=ABC234`)).toBeNull();
    expect(planFromLink(`${INVITE_PAGE_URL}?join=ABC234#plan=Mensa`)).toBeNull();
    expect(planFromLink(`${INVITE_PAGE_URL}?join=ABC234#at=2026-12-09T11:30Z`)).toBeNull();
  });

  it("refuses times that don't exist", () => {
    expect(planFromLink("uniradar://?join=ABC234#plan=Mensa&at=2026-12-09T25:30Z")).toBeNull();
    expect(planFromLink("uniradar://?join=ABC234#plan=Mensa&at=2026-13-09T11:30Z")).toBeNull();
    expect(planFromLink("uniradar://?join=ABC234#plan=Mensa&at=0026-12-09T11:30Z")).toBeNull();
  });

  it("refuses empty, too long or broken titles, and flattens line breaks", () => {
    const at = "&at=2026-12-09T11:30Z";
    expect(planFromLink(`uniradar://?join=ABC234#plan=%20%20${at}`)).toBeNull();
    expect(planFromLink(`uniradar://?join=ABC234#plan=${"a".repeat(41)}${at}`)).toBeNull();
    expect(planFromLink(`uniradar://?join=ABC234#plan=%E0%A4%A${at}`)).toBeNull();
    expect(planFromLink(`uniradar://?join=ABC234#plan=Mensa%0A%0Anow${at}`)?.title).toBe("Mensa now");
  });
});

describe("planInviteMessage", () => {
  it("says what and when, links the plan and gives the code", () => {
    const message = planInviteMessage(makePlan(), GROUP);
    const lines = message.split("\n");
    expect(lines).toHaveLength(3);
    expect(lines[0]).toMatch(/^Mensa at \d\d:30, come along!$/);
    expect(lines[1]).toContain('"Mathe II"');
    expect(lines[1]).toContain(planInviteLink(makePlan(), "ABC234"));
    expect(lines[2]).toBe("Invite code: ABC234");
  });

  it("is in German when the app is", () => {
    setLanguageForTests("de");
    const message = planInviteMessage(makePlan(), GROUP);
    expect(message).toMatch(/^Mensa um \d\d:30, komm mit!/);
    expect(message).toContain("„Mathe II“");
    expect(message).toContain("Einladungscode: ABC234");
  });
});
