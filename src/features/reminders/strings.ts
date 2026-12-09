import { defineStrings } from "@/lib/i18n/strings";

import type { HappyHourPlace } from "./happy-hour";

const PLACE_NAMES: Record<HappyHourPlace, string> = { cafeteria: "Cafeteria", insgruene: "Café insgrüne" };

// Reminders the phone schedules for itself (#219, #220): no server involved.
export const reminderStrings = defineStrings({
  en: {
    // Settings → Notifications
    mensaReminder: "Mensa at 11:00",
    mensaReminderInfo1:
      "On weekdays at 11:00, today's dishes at the Mensa Harburg, with a button that asks your group who's coming to lunch.",
    mensaReminderInfo2:
      "Your phone sets these reminders itself from the menu it already loads, so nothing is sent anywhere. No menu (weekends, holidays) means no reminder. Open the app now and then: it plans the days whose menu it knows.",
    blockedInSettings: "Blocked in your phone's settings.",
    openPhoneSettings: "Open phone settings",
    couldNotSave: "Couldn't set the reminder. Please try again.",
    // Android lists this name under the app's notification categories.
    channelName: "Mensa and happy hour",

    // The 11:00 notification. Dish names stay as the Studierendenwerk writes them (German).
    mensaTitle: (dish: string) => `🍽 Today at the Mensa: ${dish}`,
    mensaAlso: (dishes: string) => `Also: ${dishes}`,
    whosComingToLunch: "Who's coming to lunch?",

    // Settings → Notifications → happy hour (#220)
    happyHour: "Happy hour",
    happyHourInfo1:
      "15 minutes before happy hour, a reminder: in the last 15 minutes before closing, the Studierendenwerk sells some things for half the price.",
    happyHourInfo2:
      "Cafeteria Harburg (Denickestraße): salad, pasta and vegetable bars, desserts and soups. Café insgrüne (Eißendorfer Straße): snacks with toppings. Weekdays only, not on holidays or when they're closed. Your phone sets these itself; nothing is sent anywhere.",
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
    mensaReminder: "Mensa um 11:00",
    mensaReminderInfo1:
      "An Wochentagen um 11:00 die heutigen Gerichte der Mensa Harburg, mit einem Knopf, der deine Gruppe fragt, wer mit zum Mittagessen kommt.",
    mensaReminderInfo2:
      "Dein Handy stellt diese Erinnerungen selbst aus dem Speiseplan, den es sowieso lädt, es wird also nichts verschickt. Kein Speiseplan (Wochenende, Feiertag) heißt keine Erinnerung. Öffne die App ab und zu: Sie plant die Tage, deren Speiseplan sie kennt.",
    blockedInSettings: "In den Einstellungen deines Handys blockiert.",
    openPhoneSettings: "Handy-Einstellungen öffnen",
    couldNotSave: "Erinnerung konnte nicht gestellt werden. Bitte versuch es noch mal.",
    channelName: "Mensa und Happy Hour",

    mensaTitle: (dish) => `🍽 Heute in der Mensa: ${dish}`,
    mensaAlso: (dishes) => `Außerdem: ${dishes}`,
    whosComingToLunch: "Wer kommt mit essen?",

    happyHour: "Happy Hour",
    happyHourInfo1:
      "15 Minuten vor der Happy Hour eine Erinnerung: In den letzten 15 Minuten vor Schluss verkauft das Studierendenwerk manches zum halben Preis.",
    happyHourInfo2:
      "Cafeteria Harburg (Denickestraße): Salat-, Pasta- und Gemüsebar, Desserts und Suppen. Café insgrüne (Eißendorfer Straße): belegte Snacks. Nur an Wochentagen, nicht an Feiertagen oder wenn geschlossen ist. Dein Handy stellt sie selbst, es wird nichts verschickt.",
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
