import { MAX_FEEDBACK_LENGTH, validateFeedback } from "./feedback";

describe("validateFeedback", () => {
  it("accepts a normal message", () => {
    expect(validateFeedback("The radar is great")).toBeNull();
  });

  it("refuses an empty or blank message", () => {
    expect(validateFeedback("")).not.toBeNull();
    expect(validateFeedback("   \n ")).not.toBeNull();
  });

  it("counts the length without surrounding spaces, like the database", () => {
    expect(validateFeedback(` ${"x".repeat(MAX_FEEDBACK_LENGTH)} `)).toBeNull();
    expect(validateFeedback("x".repeat(MAX_FEEDBACK_LENGTH + 1))).not.toBeNull();
  });
});
