import { isPingResult, pingOutcome } from "./ping-kinds";

describe("pingOutcome", () => {
  it("confirms a ping that reached a phone", () => {
    expect(pingOutcome("ok", 1, "Lena")).toEqual({ text: "Sent. Lena gets a notification.", isSent: true });
  });

  it("says when their notifications are off", () => {
    expect(pingOutcome("ok", 0, "Lena")).toEqual({
      text: "Lena has notifications off, so this ping won't arrive.",
      isSent: false,
    });
  });

  it("explains each limit", () => {
    expect(pingOutcome("too_soon", 0, "Lena").text).toContain("a moment ago");
    expect(pingOutcome("too_many", 0, "Lena").text).toContain("for one hour");
    expect(pingOutcome("not_here", 0, "Lena").text).toBe("Lena isn't at uni any more.");
    expect(pingOutcome("not_friends", 0, "Lena").text).toBe("You're no longer in a group with Lena.");
  });
});

describe("isPingResult", () => {
  it("knows the server's answers", () => {
    expect(isPingResult("too_soon")).toBe(true);
    expect(isPingResult("something else")).toBe(false);
  });
});
