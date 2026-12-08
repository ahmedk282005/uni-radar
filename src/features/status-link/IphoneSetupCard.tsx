import "@/lib/install-local-storage";

import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";

import { InfoCard } from "@/components/ui/InfoCard";

import { fetchStatusLinkCreatedAt } from "./status-link-api";

// "Not now" hides the invitation on this device for good; Settings still has it.
const DISMISSED_KEY = "uni-radar.iphone-setup-card-dismissed";

// Web version's counterpart of the app's DetectionCard: invites iPhone users to set up the
// Shortcuts automations until they have links.
export function IphoneSetupCard() {
  const router = useRouter();
  const [hasLinks, setHasLinks] = useState<boolean | null>(null);
  const [isDismissed, setIsDismissed] = useState(() => localStorage.getItem(DISMISSED_KEY) === "yes");

  useFocusEffect(
    useCallback(() => {
      fetchStatusLinkCreatedAt()
        .then((createdAt) => setHasLinks(createdAt !== null))
        // Not worth an error on the radar; Settings leads to the same screen.
        .catch(() => setHasLinks(null));
    }, []),
  );

  if (hasLinks !== false || isDismissed) {
    return null;
  }
  return (
    <InfoCard
      title="Set your status automatically"
      info={{
        title: "Automatic status",
        text: "On iPhone, the Shortcuts app can change your status when you arrive at campus and when you leave. Setting it up takes about 3 minutes.",
      }}
      primary={{ label: "Set up", onPress: () => router.push("/iphone-setup") }}
      secondary={{
        label: "Not now",
        onPress: () => {
          localStorage.setItem(DISMISSED_KEY, "yes");
          setIsDismissed(true);
        },
      }}
    />
  );
}
