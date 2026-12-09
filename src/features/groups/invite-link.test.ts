import { inviteCodeFromText, inviteLink, withoutInviteParam, INVITE_PAGE_URL } from "./invite-link";

describe("inviteLink", () => {
  it("points to the invite page with the code", () => {
    expect(inviteLink("k7qx-3m")).toBe(`${INVITE_PAGE_URL}?join=K7QX3M`);
    expect(INVITE_PAGE_URL).toBe("https://ahmedk282005.github.io/uni-radar/app/");
  });
});

describe("inviteCodeFromText", () => {
  it("reads our own link back", () => {
    expect(inviteCodeFromText(inviteLink("K7QX3M"))).toBe("K7QX3M");
  });

  it("reads the code from app links and links with other parameters", () => {
    expect(inviteCodeFromText("uniradar://?join=k7qx3m")).toBe("K7QX3M");
    expect(inviteCodeFromText(`${INVITE_PAGE_URL}?utm=x&join=K7QX3M#top`)).toBe("K7QX3M");
  });

  it("accepts a bare code", () => {
    expect(inviteCodeFromText(" k7qx-3m ")).toBe("K7QX3M");
  });

  it("ignores links without a code and codes that can't exist", () => {
    expect(inviteCodeFromText("https://www.tuhh.de/")).toBeNull();
    expect(inviteCodeFromText(`${INVITE_PAGE_URL}?join=K7QX`)).toBeNull();
    expect(inviteCodeFromText(`${INVITE_PAGE_URL}?join=K0QX3M`)).toBeNull();
    expect(inviteCodeFromText("hello world")).toBeNull();
    expect(inviteCodeFromText("")).toBeNull();
  });
});

describe("withoutInviteParam", () => {
  it("removes only the join parameter", () => {
    expect(withoutInviteParam(`${INVITE_PAGE_URL}?join=K7QX3M`)).toBe(INVITE_PAGE_URL);
    expect(withoutInviteParam(`${INVITE_PAGE_URL}?join=K7QX3M&a=1`)).toBe(`${INVITE_PAGE_URL}?a=1`);
    expect(withoutInviteParam(`${INVITE_PAGE_URL}?a=1&join=K7QX3M#x`)).toBe(`${INVITE_PAGE_URL}?a=1#x`);
    expect(withoutInviteParam(`${INVITE_PAGE_URL}sign-in`)).toBe(`${INVITE_PAGE_URL}sign-in`);
  });
});
