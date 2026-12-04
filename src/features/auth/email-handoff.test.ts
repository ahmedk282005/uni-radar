import { handOverEmail, takeHandedOverEmail } from "./email-handoff";

describe("email handoff", () => {
  it("hands the trimmed email over once", () => {
    handOverEmail("  lena@example.com ");
    expect(takeHandedOverEmail()).toBe("lena@example.com");
    expect(takeHandedOverEmail()).toBe("");
  });
});
