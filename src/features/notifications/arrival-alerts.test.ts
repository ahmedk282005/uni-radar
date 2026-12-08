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
  it("says nothing while it's off (the explanation is behind the ⓘ)", () => {
    expect(sharingCaption(false, [])).toBeNull();
    // Followers left over from before it was turned off count for nothing.
    expect(sharingCaption(false, ["Lena"])).toBeNull();
  });

  it("says when nobody follows yet", () => {
    expect(sharingCaption(true, [])).toBe("Nobody follows you yet.");
  });

  it("names who follows you, alphabetically", () => {
    expect(sharingCaption(true, ["Lena"])).toBe("Lena follows you.");
    expect(sharingCaption(true, ["Mia", "Jonas", "Lena"])).toBe("Jonas, Lena and Mia follow you.");
  });
});
