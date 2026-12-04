import { handOverEmail, takeHandedOverEmail, takeHandedOverReason } from "./email-handoff";

describe("email handoff", () => {
  it("hands the trimmed email over once", () => {
    handOverEmail("  lena@example.com ");
    expect(takeHandedOverEmail()).toBe("lena@example.com");
    expect(takeHandedOverEmail()).toBe("");
  });

  it("hands the reason over once", () => {
    handOverEmail("lena@example.com", "sign-in");
    expect(takeHandedOverReason()).toBe("sign-in");
    expect(takeHandedOverReason()).toBeNull();
  });
});
