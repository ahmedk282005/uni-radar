// The home-screen widget's texts (#29), English and German (#154).
//
// Written as a typed table instead of with defineStrings(): FriendsWidget.tsx loads this file for
// the widget's first text, and the Android build evaluates that file with a bundler that turns
// "@/" and every package into empty modules (see widget-content.ts). A type-only import is
// removed before that, so the German table is still checked against the English one.
import type { Strings, Translation } from "../../lib/i18n/strings";

const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DE_DAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

const en = {
  // The radar's words (presenceStrings.nobodyAtUniYet / friendsAtUni), the number shown apart.
  nobodyAtUniYet: "Nobody at uni yet",
  friendsAtUni: (count: number) => (count === 1 ? "friend at uni" : "friends at uni"),
  // "Updated Tue 14:05": a weekday, because "today" would turn into a lie overnight.
  updated: (weekday: number, time: string) => `Updated ${EN_DAYS[weekday]} ${time}`,
  openToSee: "Open Campus Radar to see who's at uni",
};

// Either language: the English table with plain string results.
export type WidgetTexts = Translation<typeof en>;

export const widgetStrings: Strings<typeof en> = {
  en,
  de: {
    nobodyAtUniYet: "Noch niemand an der Uni",
    friendsAtUni: (count) => (count === 1 ? "Freund an der Uni" : "Freunde an der Uni"),
    updated: (weekday, time) => `Aktualisiert ${DE_DAYS[weekday]} ${time}`,
    openToSee: "Öffne Campus Radar, um zu sehen, wer an der Uni ist",
  },
};
