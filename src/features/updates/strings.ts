import { defineStrings } from "@/lib/i18n/strings";

// The banner when an update has downloaded (#81), or a new install is out (#264).
export const updateStrings = defineStrings({
  en: {
    newVersionReady: "New version ready",
    restartToUse: "Restart to use it now.",
    restart: "Restart",
    later: "Later",
    newInstallAvailable: "New version available",
    installAndroid: "Install it to keep getting updates.",
    installIos: "Update it in TestFlight to keep getting updates.",
    update: "Update",
  },
  de: {
    newVersionReady: "Neue Version bereit",
    restartToUse: "Starte neu, um sie jetzt zu nutzen.",
    restart: "Neu starten",
    later: "Später",
    newInstallAvailable: "Neue Version verfügbar",
    installAndroid: "Installiere sie, um weiter Updates zu bekommen.",
    installIos: "Aktualisiere sie in TestFlight, um weiter Updates zu bekommen.",
    update: "Aktualisieren",
  },
});
