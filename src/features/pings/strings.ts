import { defineStrings } from "@/lib/i18n/strings";

import type { PingKind } from "./ping-kinds";

// Quick pings (#26): a wave or "Coffee?" as one notification. The notification itself is worded
// on the server (#155).
export const pingStrings = defineStrings({
  en: {
    label: (kind: PingKind) => ({ wave: "Wave", coffee: "Coffee?", mensa: "Mensa?", study: "Study together?" })[kind],
    ping: "Ping",
    pingName: (name: string) => `Ping ${name}`,
    subtitle: "One tap sends one notification. Nothing about where you are.",
    choiceLabel: (choice: string, name: string | null) => `${choice} to ${name ?? "friend"}`,
    sent: (name: string) => `Sent. ${name} gets a notification.`,
    notificationsOff: (name: string) => `${name} has notifications off, so this ping won't arrive.`,
    tooSoon: (name: string) => `You pinged ${name} a moment ago. Try again in a few minutes.`,
    tooMany: "That's a lot of pings for one hour. Try again later.",
    notHere: (name: string) => `${name} isn't at uni any more.`,
    notFriends: (name: string) => `You're no longer in a group with ${name}.`,
    couldNotSend: "Couldn't send.",
    sendError: "Couldn't send. Check your connection and try again.",
  },
  de: {
    label: (kind) => ({ wave: "Winken", coffee: "Kaffee?", mensa: "Mensa?", study: "Zusammen lernen?" })[kind],
    ping: "Anpingen",
    pingName: (name) => `${name} anpingen`,
    subtitle: "Ein Tipp schickt eine Mitteilung. Nichts darüber, wo du bist.",
    choiceLabel: (choice, name) => `${choice} an ${name ?? "Freund"}`,
    sent: (name) => `Gesendet. ${name} bekommt eine Mitteilung.`,
    notificationsOff: (name) => `${name} hat Mitteilungen aus, dieser Ping kommt also nicht an.`,
    tooSoon: (name) => `Du hast ${name} gerade erst angepingt. Versuch es in ein paar Minuten noch mal.`,
    tooMany: "Das sind viele Pings für eine Stunde. Versuch es später noch mal.",
    notHere: (name) => `${name} ist nicht mehr an der Uni.`,
    notFriends: (name) => `Du bist mit ${name} in keiner Gruppe mehr.`,
    couldNotSend: "Konnte nicht gesendet werden.",
    sendError: "Konnte nicht gesendet werden. Prüf deine Verbindung und versuch es noch mal.",
  },
});
