import { accountLanguageNeedsSaving } from "./account-language";

describe("accountLanguageNeedsSaving", () => {
  it("saves the language for accounts that have none yet", () => {
    expect(accountLanguageNeedsSaving({ display_name: "Lena" }, "de")).toBe(true);
    expect(accountLanguageNeedsSaving({}, "en")).toBe(true);
    expect(accountLanguageNeedsSaving(undefined, "en")).toBe(true);
    expect(accountLanguageNeedsSaving(null, "de")).toBe(true);
  });

  it("saves it again when the person changed the language", () => {
    expect(accountLanguageNeedsSaving({ language: "en" }, "de")).toBe(true);
    expect(accountLanguageNeedsSaving({ language: "de" }, "en")).toBe(true);
  });

  it("does nothing when the saved language is already right", () => {
    expect(accountLanguageNeedsSaving({ language: "de", display_name: "Lena" }, "de")).toBe(false);
    expect(accountLanguageNeedsSaving({ language: "en" }, "en")).toBe(false);
  });
});
