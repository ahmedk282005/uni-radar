import { friendErrorMessage, validateFriendCode } from "./friend-errors";

describe("validateFriendCode", () => {
  it("accepts codes as people copy them from chats", () => {
    expect(validateFriendCode("R4TN8K")).toBeNull();
    expect(validateFriendCode(" r4tn-8k ")).toBeNull();
  });

  it("asks for a code when the field is empty", () => {
    expect(validateFriendCode("  ")).toBe("Please enter your friend's code.");
  });

  it("refuses codes that can't exist", () => {
    expect(validateFriendCode("R4TN")).toMatch(/6 letters and digits/);
    expect(validateFriendCode("R0TN8K")).toMatch(/6 letters and digits/);
  });
});

describe("friendErrorMessage", () => {
  it("explains the database's own error codes", () => {
    expect(friendErrorMessage("UR429")).toMatch(/Too many wrong codes/);
    expect(friendErrorMessage("UR420")).toMatch(/20 friend requests/);
    expect(friendErrorMessage("UR422")).toMatch(/your own friend code/);
    expect(friendErrorMessage("P0002")).toMatch(/isn't open any more/);
    expect(friendErrorMessage("UR423")).toMatch(/people from your groups/);
    expect(friendErrorMessage("42501")).toMatch(/sign in again/);
  });

  it("falls back to a connection hint", () => {
    expect(friendErrorMessage(undefined)).toMatch(/connection/);
    expect(friendErrorMessage("XX000")).toMatch(/connection/);
  });
});
