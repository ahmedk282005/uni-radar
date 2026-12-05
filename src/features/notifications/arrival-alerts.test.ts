import { bellLabel, bellState, sharingCaption } from "./arrival-alerts";

describe("bellState", () => {
  it("needs the friend's OK first", () => {
    expect(bellState(false, false)).toBe("not-allowed");
    // A follow left over from before they turned it off counts for nothing.
    expect(bellState(false, true)).toBe("not-allowed");
  });

  it("shows whether you follow them", () => {
    expect(bellState(true, true)).toBe("on");
    expect(bellState(true, false)).toBe("off");
  });
});

describe("bellLabel", () => {
  it("says what a tap does", () => {
    expect(bellLabel("off", "Lena")).toBe("Tell me when Lena arrives");
    expect(bellLabel("on", "Lena")).toBe("You'll hear when Lena arrives. Tap to stop.");
    expect(bellLabel("not-allowed", "Lena")).toBe("Lena hasn't allowed arrival notifications");
  });
});

describe("sharingCaption", () => {
  it("explains the switch while it's off", () => {
    expect(sharingCaption(false, [])).toContain("never where");
  });

  it("says when nobody follows yet", () => {
    expect(sharingCaption(true, [])).toContain("Nobody has asked yet");
  });

  it("names who follows you, alphabetically", () => {
    expect(sharingCaption(true, ["Lena"])).toBe(
      "On. Lena gets a notification when you arrive. Only that you arrived, never where.",
    );
    expect(sharingCaption(true, ["Mia", "Jonas", "Lena"])).toBe(
      "On. Jonas, Lena and Mia get a notification when you arrive. Only that you arrived, never where.",
    );
  });
});
