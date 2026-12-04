import { statusLinkUrl } from "./status-link-url";

describe("statusLinkUrl", () => {
  it("builds the arrive and leave links", () => {
    expect(statusLinkUrl("https://abc.supabase.co", "f00d", "at_uni")).toBe(
      "https://abc.supabase.co/functions/v1/status-link?token=f00d&status=at_uni",
    );
    expect(statusLinkUrl("https://abc.supabase.co/", "f00d", "not_at_uni")).toBe(
      "https://abc.supabase.co/functions/v1/status-link?token=f00d&status=not_at_uni",
    );
  });
});
