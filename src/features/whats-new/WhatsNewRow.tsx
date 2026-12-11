import { useRouter } from "expo-router";

import { SettingsRow } from "@/components/ui/SettingsRow";
import { settingsStrings } from "@/features/settings/strings";
import { useStrings } from "@/lib/i18n/strings";

// Settings → Help & info: the newest "What's new" tour again (#87).
export function WhatsNewRow() {
  const router = useRouter();
  const s = useStrings(settingsStrings);
  return <SettingsRow title={s.whatsNew} onPress={() => router.push("/whats-new")} />;
}
