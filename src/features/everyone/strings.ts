import { defineStrings } from "@/lib/i18n/strings";

// Everyone on campus (#122): avatars of people you don't know.
export const everyoneStrings = defineStrings({
  en: {
    strangers: (count: number) => (count === 1 ? "1 person you don't know" : `${count} people you don't know`),
    everyoneInfoTitle: "Everyone",
    everyoneInfo1:
      "Everyone on the radar shows who is at TUHH right now. People who don't know you see your avatar, never your name.",
    everyoneInfo2:
      "Turned off, they don't see you and you aren't counted on campus. Your groups and friends still see you as always.",
    everyoneInfo3: "Ghost mode always hides you from everyone.",
    yourAvatar: "Your avatar",
    avatarInfo1: "People who don't know you see this animal instead of your name in Everyone.",
    avatarInfo2:
      "Everyone starts with a random one. Change it whenever you like; your groups and friends always see your name.",
    changeAvatarLabel: (avatar: string) => `Your avatar: ${avatar}. Change`,
    change: "Change",
    pickAvatar: "Pick your avatar",
    pickAvatarSubtitle: "Only people who don't know you see it.",
    couldNotLoadAvatar: "Couldn't load your avatar.",
    couldNotSave: "Couldn't save.",
    loadEveryoneError: "Couldn't load Everyone. Pull down to try again.",
    loadAvatarError: "Couldn't load your avatar. Check your connection and try again.",
    saveError: "Couldn't save. Check your connection and try again.",
  },
  de: {
    strangers: (count) => (count === 1 ? "1 Person, die du nicht kennst" : `${count} Personen, die du nicht kennst`),
    everyoneInfoTitle: "Alle",
    everyoneInfo1:
      "„Alle“ auf dem Radar zeigt, wer gerade an der TUHH ist. Wer dich nicht kennt, sieht deinen Avatar, nie deinen Namen.",
    everyoneInfo2:
      "Ausgeschaltet sieht man dich dort nicht und du wirst auf dem Campus nicht mitgezählt. Deine Gruppen und Freunde sehen dich wie immer.",
    everyoneInfo3: "Der Geistmodus versteckt dich immer vor allen.",
    yourAvatar: "Dein Avatar",
    avatarInfo1: "Wer dich nicht kennt, sieht bei „Alle“ dieses Tier statt deines Namens.",
    avatarInfo2:
      "Am Anfang bekommt jede Person ein zufälliges. Du kannst es jederzeit ändern; deine Gruppen und Freunde sehen immer deinen Namen.",
    changeAvatarLabel: (avatar) => `Dein Avatar: ${avatar}. Ändern`,
    change: "Ändern",
    pickAvatar: "Wähl deinen Avatar",
    pickAvatarSubtitle: "Nur Leute, die dich nicht kennen, sehen ihn.",
    couldNotLoadAvatar: "Dein Avatar konnte nicht geladen werden.",
    couldNotSave: "Speichern hat nicht geklappt.",
    loadEveryoneError: "„Alle“ konnte nicht geladen werden. Zum Aktualisieren nach unten ziehen.",
    loadAvatarError: "Dein Avatar konnte nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    saveError: "Speichern hat nicht geklappt. Prüf deine Verbindung und versuch es noch mal.",
  },
});
