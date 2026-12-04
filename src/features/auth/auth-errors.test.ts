import { getAuthErrorMessage } from "./auth-errors";

describe("getAuthErrorMessage", () => {
  it("explains password-reset problems", () => {
    expect(getAuthErrorMessage("otp_expired")).toMatch(/expired/);
    expect(getAuthErrorMessage("same_password")).toMatch(/current password/);
    expect(getAuthErrorMessage("over_email_send_rate_limit")).toMatch(/wait/);
  });

  it("falls back to a connection hint for unknown or missing codes", () => {
    expect(getAuthErrorMessage(undefined)).toMatch(/connection/);
    expect(getAuthErrorMessage("something_new")).toMatch(/connection/);
  });
});
