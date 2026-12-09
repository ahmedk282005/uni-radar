import { defineStrings } from "@/lib/i18n/strings";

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
  },
});
