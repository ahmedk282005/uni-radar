import { languageFromLocale, parseLanguagePreference, resolveLanguage } from "./language";
import { defineStrings, setLanguageForTests, strings } from "./strings";

describe("languageFromLocale", () => {
  it("reads German from every way phones write it", () => {
    expect(languageFromLocale("de")).toBe("de");
    expect(languageFromLocale("de-DE")).toBe("de");
    expect(languageFromLocale("de_AT")).toBe("de");
    expect(languageFromLocale("DE-ch")).toBe("de");
  });

  it("uses English for every other language, also English on a German-region phone", () => {
    expect(languageFromLocale("en-DE")).toBe("en");
    expect(languageFromLocale("en_US")).toBe("en");
    expect(languageFromLocale("tr-TR")).toBe("en");
    expect(languageFromLocale("dev")).toBe("en");
    expect(languageFromLocale(null)).toBe("en");
    expect(languageFromLocale(undefined)).toBe("en");
  });
});

describe("resolveLanguage", () => {
  it("stays English while German isn't ready", () => {
    expect(resolveLanguage("system", "de-DE", false)).toBe("en");
    expect(resolveLanguage("de", "de-DE", false)).toBe("en");
  });

  it("follows the phone unless someone picked a language", () => {
    expect(resolveLanguage("system", "de-DE", true)).toBe("de");
    expect(resolveLanguage("system", "en-GB", true)).toBe("en");
    expect(resolveLanguage("en", "de-DE", true)).toBe("en");
    expect(resolveLanguage("de", "en-GB", true)).toBe("de");
  });
});

describe("parseLanguagePreference", () => {
  it("treats anything unknown as following the phone", () => {
    expect(parseLanguagePreference(null)).toBe("system");
    expect(parseLanguagePreference("fr")).toBe("system");
    expect(parseLanguagePreference("de")).toBe("de");
  });
});

describe("strings", () => {
  const table = defineStrings({
    en: { hello: "Hello", people: (n: number) => (n === 1 ? "1 person" : `${n} people`) },
    de: { hello: "Hallo", people: (n) => (n === 1 ? "1 Person" : `${n} Personen`) },
  });

  afterEach(() => setLanguageForTests("en"));

  it("returns the texts in the current language", () => {
    expect(strings(table).hello).toBe("Hello");
    expect(strings(table).people(3)).toBe("3 people");
    setLanguageForTests("de");
    expect(strings(table).hello).toBe("Hallo");
    expect(strings(table).people(1)).toBe("1 Person");
  });
});
