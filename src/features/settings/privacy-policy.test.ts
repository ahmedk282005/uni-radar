import { privacyPolicyUrl } from "./privacy-policy";

describe("privacyPolicyUrl", () => {
  it("opens the policy in the app's language", () => {
    expect(privacyPolicyUrl("en")).toBe("https://ahmedk282005.github.io/uni-radar/privacy.html");
    expect(privacyPolicyUrl("de")).toBe("https://ahmedk282005.github.io/uni-radar/datenschutz.html");
  });
});
