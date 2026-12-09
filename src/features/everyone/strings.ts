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
    // The one-time question (#159).
    questionLabel: "Everyone on campus",
    questionTitle: "Show you in Everyone?",
    questionBody1:
      "Everyone on the radar shows who is at TUHH right now. People who don't know you see only your avatar, never your name, and you count towards the campus numbers.",
    questionYourAvatar: (avatar: string) => `Your avatar is ${avatar}. You can change it in Settings.`,
    questionBody2: "Your groups and friends see you either way. Ghost mode always hides you from everyone.",
    questionRecommend: "We recommend yes: Everyone only works when lots of people are in it.",
    questionYes: "Yes, show me (recommended)",
    questionNo: "No, keep me out",
    questionChangeLater: "You can change this any time in Settings → Privacy.",
  },
  de: {
    strangers: (count) => (count === 1 ? "1 Person, die du nicht kennst" : `${count} Leute, die du nicht kennst`),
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
    questionLabel: "Alle auf dem Campus",
    questionTitle: "Dich bei „Alle“ zeigen?",
    questionBody1:
      "„Alle“ auf dem Radar zeigt, wer gerade an der TUHH ist. Wer dich nicht kennt, sieht nur deinen Avatar, nie deinen Namen, und du zählst bei den Zahlen auf dem Campus mit.",
    questionYourAvatar: (avatar) => `Dein Avatar ist ${avatar}. Du kannst ihn in den Einstellungen ändern.`,
    questionBody2: "Deine Gruppen und Freunde sehen dich so oder so. Der Geistmodus versteckt dich immer vor allen.",
    questionRecommend: "Wir empfehlen Ja: „Alle“ funktioniert nur, wenn viele mitmachen.",
    questionYes: "Ja, zeig mich (empfohlen)",
    questionNo: "Nein, lieber nicht",
    questionChangeLater: "Du kannst das jederzeit unter Einstellungen → Privatsphäre ändern.",
  },
});
