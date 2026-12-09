import { inviteLink, INVITE_PAGE_URL } from "@/features/groups/invite-link";

import { friendCodeFromLink, friendLink, friendShareMessage, readScannedCode, withoutFriendParam } from "./friend-link";

describe("friendLink", () => {
  it("points to the web version's start page with the code", () => {
    expect(friendLink("r4tn-8k")).toBe(`${INVITE_PAGE_URL}?friend=R4TN8K`);
  });
});

describe("friendCodeFromLink", () => {
  it("reads our own link back, and app links", () => {
    expect(friendCodeFromLink(friendLink("R4TN8K"))).toBe("R4TN8K");
    expect(friendCodeFromLink("uniradar://?friend=r4tn8k")).toBe("R4TN8K");
    expect(friendCodeFromLink(`${INVITE_PAGE_URL}?utm=x&friend=R4TN8K#top`)).toBe("R4TN8K");
  });

  it("ignores group invites, bare codes and codes that can't exist", () => {
    expect(friendCodeFromLink(inviteLink("K7QX3M"))).toBeNull();
    expect(friendCodeFromLink("R4TN8K")).toBeNull();
    expect(friendCodeFromLink(`${INVITE_PAGE_URL}?friend=R4TN`)).toBeNull();
    expect(friendCodeFromLink(`${INVITE_PAGE_URL}?friend=R0TN8K`)).toBeNull();
    expect(friendCodeFromLink(`${INVITE_PAGE_URL}?befriend=R4TN8K`)).toBeNull();
    expect(friendCodeFromLink("")).toBeNull();
  });
});

describe("withoutFriendParam", () => {
  it("removes only the friend parameter", () => {
    expect(withoutFriendParam(`${INVITE_PAGE_URL}?friend=R4TN8K`)).toBe(INVITE_PAGE_URL);
    expect(withoutFriendParam(`${INVITE_PAGE_URL}?friend=R4TN8K&a=1`)).toBe(`${INVITE_PAGE_URL}?a=1`);
    expect(withoutFriendParam(`${INVITE_PAGE_URL}?a=1&friend=R4TN8K#x`)).toBe(`${INVITE_PAGE_URL}?a=1#x`);
    expect(withoutFriendParam(`${INVITE_PAGE_URL}?join=K7QX3M`)).toBe(`${INVITE_PAGE_URL}?join=K7QX3M`);
  });
});

describe("readScannedCode", () => {
  it("tells friend codes from group invites", () => {
    expect(readScannedCode(friendLink("R4TN8K"))).toEqual({ kind: "friend", code: "R4TN8K" });
    expect(readScannedCode(inviteLink("K7QX3M"))).toEqual({ kind: "group", code: "K7QX3M" });
  });

  it("takes a bare code as either", () => {
    expect(readScannedCode(" k7qx-3m ")).toEqual({ kind: "either", code: "K7QX3M" });
  });

  it("ignores anything else", () => {
    expect(readScannedCode("https://www.tuhh.de/")).toBeNull();
    expect(readScannedCode("hello world")).toBeNull();
  });
});

describe("friendShareMessage", () => {
  it("has the link, the code and where to get the app", () => {
    const message = friendShareMessage("r4tn8k");
    expect(message).toContain(friendLink("R4TN8K"));
    expect(message).toContain("code R4TN8K");
    expect(message).toContain("https://ahmedk282005.github.io/uni-radar/");
  });
});
