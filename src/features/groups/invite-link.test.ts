import { inviteCodeFromText, inviteLink, withoutInviteParam, WEB_APP_URL } from "./invite-link";

describe("inviteLink", () => {
  it("points to the web version's start page with the code", () => {
    expect(inviteLink("k7qx-3m")).toBe(`${WEB_APP_URL}?join=K7QX3M`);
    expect(WEB_APP_URL).toBe("https://ahmedk282005.github.io/uni-radar/app/");
  });
});

describe("inviteCodeFromText", () => {
  it("reads our own link back", () => {
    expect(inviteCodeFromText(inviteLink("K7QX3M"))).toBe("K7QX3M");
  });

  it("reads the code from app links and links with other parameters", () => {
    expect(inviteCodeFromText("uniradar://?join=k7qx3m")).toBe("K7QX3M");
    expect(inviteCodeFromText(`${WEB_APP_URL}?utm=x&join=K7QX3M#top`)).toBe("K7QX3M");
  });

  it("accepts a bare code", () => {
    expect(inviteCodeFromText(" k7qx-3m ")).toBe("K7QX3M");
  });

  it("ignores links without a code and codes that can't exist", () => {
    expect(inviteCodeFromText("https://www.tuhh.de/")).toBeNull();
    expect(inviteCodeFromText(`${WEB_APP_URL}?join=K7QX`)).toBeNull();
    expect(inviteCodeFromText(`${WEB_APP_URL}?join=K0QX3M`)).toBeNull();
    expect(inviteCodeFromText("hello world")).toBeNull();
    expect(inviteCodeFromText("")).toBeNull();
  });
});

describe("withoutInviteParam", () => {
  it("removes only the join parameter", () => {
    expect(withoutInviteParam(`${WEB_APP_URL}?join=K7QX3M`)).toBe(WEB_APP_URL);
    expect(withoutInviteParam(`${WEB_APP_URL}?join=K7QX3M&a=1`)).toBe(`${WEB_APP_URL}?a=1`);
    expect(withoutInviteParam(`${WEB_APP_URL}?a=1&join=K7QX3M#x`)).toBe(`${WEB_APP_URL}?a=1#x`);
    expect(withoutInviteParam(`${WEB_APP_URL}sign-in`)).toBe(`${WEB_APP_URL}sign-in`);
  });
});
