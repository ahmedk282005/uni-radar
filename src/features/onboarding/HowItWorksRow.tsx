import { useRouter } from "expo-router";

import { SettingsRow } from "@/components/ui/SettingsRow";
import { settingsStrings } from "@/features/settings/strings";
import { useStrings } from "@/lib/i18n/strings";

// Settings → Help & info: opens the page that explains the app again.
export function HowItWorksRow() {
  const router = useRouter();
  const s = useStrings(settingsStrings);
  return <SettingsRow title={s.howItWorks} onPress={() => router.push("/how-it-works")} />;
}
