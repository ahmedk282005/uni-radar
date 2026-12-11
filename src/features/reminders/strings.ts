import { defineStrings } from "@/lib/i18n/strings";

import type { HappyHourPlace } from "./happy-hour";

const PLACE_NAMES: Record<HappyHourPlace, string> = { cafeteria: "Cafeteria", insgruene: "Café insgrüne" };

// Reminders the phone schedules for itself (#220): no server involved.
export const reminderStrings = defineStrings({
  en: {
    // Settings → Notifications
    blockedInSettings: "Blocked in your phone's settings.",
    openPhoneSettings: "Open phone settings",
    couldNotSave: "Couldn't set the reminder. Please try again.",
    // Android lists this name under the app's notification categories.
    channelName: "Reminders",

    // On the Mensa view, under the day's title.
    whosComingToLunch: "Who's coming to lunch?",

    // Settings → Notifications → happy hour (#220). No ⓘ (#297): the switch says what it does,
    // and the places appear as chips once it's on.
    happyHour: "Happy hour reminder",
    placeName: (place: HappyHourPlace) => PLACE_NAMES[place],
    happyHourTitle: (place: HappyHourPlace) =>
      place === "cafeteria" ? "🥗 Happy hour at the Cafeteria in 15 min" : "🥪 Happy hour at Café insgrüne in 15 min",
    happyHourBody: (place: HappyHourPlace, time: string) =>
      place === "cafeteria"
        ? `From ${time}: salad, pasta and vegetable bars, desserts and soups for half the price.`
        : `From ${time}: snacks with toppings for half the price.`,
    // On the Mensa view, under the day's title.
    happyHourLine: (time: string) => `🥗 Happy hour at the Cafeteria from ${time}: self-service half price`,
  },
  de: {
    blockedInSettings: "In den Einstellungen deines Handys blockiert.",
    openPhoneSettings: "Handy-Einstellungen öffnen",
    couldNotSave: "Erinnerung konnte nicht gestellt werden. Bitte versuch es noch mal.",
    channelName: "Erinnerungen",

    whosComingToLunch: "Wer kommt mit essen?",

    happyHour: "Happy-Hour-Erinnerung",
    placeName: (place) => PLACE_NAMES[place],
    happyHourTitle: (place) =>
      place === "cafeteria" ? "🥗 Happy Hour in der Cafeteria in 15 Min." : "🥪 Happy Hour im Café insgrüne in 15 Min.",
    happyHourBody: (place, time) =>
      place === "cafeteria"
        ? `Ab ${time}: Salat-, Pasta- und Gemüsebar, Desserts und Suppen zum halben Preis.`
        : `Ab ${time}: belegte Snacks zum halben Preis.`,
    happyHourLine: (time) => `🥗 Happy Hour in der Cafeteria ab ${time}: Selbstbedienung zum halben Preis`,
  },
});
