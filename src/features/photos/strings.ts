import { defineStrings } from "@/lib/i18n/strings";

// Your profile photo (#321): Settings → Profile → Photo, and the one-time suggestion on the radar.
export const photoStrings = defineStrings({
  en: {
    photo: "Photo",
    // On the right of the Settings row when there's no photo yet.
    add: "Add",
    sheetTitle: "Your photo",
    sheetSubtitle: "Friends and your groups see it on the radar. In Everyone you stay an animal.",
    chooseFromPhotos: "Choose from your photos",
    takePhoto: "Take a photo",
    removePhoto: "Remove photo",
    // Under the buttons, so nobody wonders what happens to the picture.
    howItIsSaved: "Your phone makes it small and removes hidden details like where it was taken before it's saved.",
    saveError: "Couldn't save your photo. Check your connection and try again.",
    removeError: "Couldn't remove your photo. Check your connection and try again.",
    readError: "Couldn't read that picture. Try another one.",
    cameraOff: "Camera access is off for Campus Radar. You can turn it on in your phone's settings.",
    openPhoneSettings: "Open phone settings",
    // The suggestion on the radar, shown once.
    promptTitle: "Add a photo of yourself?",
    promptText: "Friends spot you faster on the radar. Only your friends and groups see it.",
    promptAdd: "Add photo",
    notNow: "Not now",
  },
  de: {
    photo: "Foto",
    add: "Hinzufügen",
    sheetTitle: "Dein Foto",
    sheetSubtitle: "Freunde und deine Gruppen sehen es auf dem Radar. Bei Alle bleibst du ein Tier.",
    chooseFromPhotos: "Aus deinen Fotos wählen",
    takePhoto: "Foto aufnehmen",
    removePhoto: "Foto entfernen",
    howItIsSaved: "Dein Handy macht es klein und entfernt versteckte Angaben wie den Aufnahmeort, bevor es gespeichert wird.",
    saveError: "Dein Foto konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    removeError: "Dein Foto konnte nicht entfernt werden. Prüf deine Verbindung und versuch es noch mal.",
    readError: "Dieses Bild konnte nicht gelesen werden. Versuch ein anderes.",
    cameraOff: "Der Kamerazugriff ist für Campus Radar aus. Du kannst ihn in den Einstellungen deines Handys einschalten.",
    openPhoneSettings: "Handy-Einstellungen öffnen",
    promptTitle: "Ein Foto von dir hinzufügen?",
    promptText: "Freunde finden dich schneller auf dem Radar. Nur deine Freunde und Gruppen sehen es.",
    promptAdd: "Foto hinzufügen",
    notNow: "Nicht jetzt",
  },
});
