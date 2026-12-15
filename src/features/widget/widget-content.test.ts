import { radarHeadline } from "@/features/presence/radar";
import { setLanguageForTests } from "@/lib/i18n/strings";
import { darkColors, lightColors } from "@/theme/colors";

import { widgetStrings } from "./strings";
import { friendsAtUniContent, signedOutContent, updatedLabel } from "./widget-content";

// Tuesday, 8 December 2026, 14:05 in the phone's time zone.
const TUESDAY = new Date(2026, 11, 8, 14, 5);
const EN = widgetStrings.en;
const DE = widgetStrings.de;

afterEach(() => setLanguageForTests("en"));

describe("friendsAtUniContent", () => {
  it("shows the number big, with the radar's words next to it", () => {
    for (const count of [1, 3, 12]) {
      const content = friendsAtUniContent(count, TUESDAY, EN);
      expect(content.count).toBe(String(count));
      expect(`${content.count} ${content.label}`).toBe(radarHeadline(count));
    }
  });

  it("says nobody is there instead of showing a 0", () => {
    const content = friendsAtUniContent(0, TUESDAY, EN);
    expect(content.count).toBe("");
    expect(content.label).toBe(radarHeadline(0));
  });

  it("uses the radar's German words in German", () => {
    setLanguageForTests("de");
    for (const count of [1, 3]) {
      const content = friendsAtUniContent(count, TUESDAY, DE);
      expect(`${content.count} ${content.label}`).toBe(radarHeadline(count));
    }
    expect(friendsAtUniContent(0, TUESDAY, DE).label).toBe(radarHeadline(0));
  });

  it("says when it was checked", () => {
    expect(friendsAtUniContent(2, TUESDAY, EN).detail).toBe("Updated Tue 14:05");
    expect(friendsAtUniContent(2, TUESDAY, DE).detail).toBe("Aktualisiert Di 14:05");
  });

  it("uses the app's colours in both modes, the number in the at-uni colour", () => {
    const content = friendsAtUniContent(2, TUESDAY, EN);
    expect(content.light).toEqual({
      background: lightColors.surface,
      text: lightColors.text,
      muted: lightColors.textMuted,
      count: lightColors.here,
    });
    expect(content.dark.count).toBe(darkColors.here);
    expect(content.dark.background).toBe(darkColors.surface);
  });

  it("holds only plain values, because the widget's engine only gets JSON", () => {
    const content = friendsAtUniContent(4, TUESDAY, DE);
    expect(JSON.parse(JSON.stringify(content))).toEqual(content);
  });
});

describe("signedOutContent", () => {
  it("shows no number and nobody, just what to do", () => {
    const content = signedOutContent(EN);
    expect(content.count).toBe("");
    expect(content.detail).toBe("");
    expect(content.label).toBe("Open Campus Radar to see who's at uni");
    expect(signedOutContent(DE).label).toBe("Öffne Campus Radar, um zu sehen, wer an der Uni ist");
  });
});

describe("updatedLabel", () => {
  it("names the weekday, so an old number doesn't pass as today's", () => {
    expect(updatedLabel(new Date(2026, 11, 7, 9, 0), EN)).toBe("Updated Mon 09:00");
    expect(updatedLabel(new Date(2026, 11, 13, 23, 59), EN)).toBe("Updated Sun 23:59");
    expect(updatedLabel(new Date(2026, 11, 13, 23, 59), DE)).toBe("Aktualisiert So 23:59");
  });
});
