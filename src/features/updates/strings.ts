import { defineStrings } from "@/lib/i18n/strings";

// The banner when an update has downloaded (#81).
export const updateStrings = defineStrings({
  en: {
    newVersionReady: "New version ready",
    restartToUse: "Restart to use it now.",
    restart: "Restart",
    later: "Later",
  },
  de: {
    newVersionReady: "Neue Version bereit",
    restartToUse: "Starte neu, um sie jetzt zu nutzen.",
    restart: "Neu starten",
    later: "Später",
  },
});
