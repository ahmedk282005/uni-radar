import { Linking } from "react-native";

import { SettingsRow } from "@/components/ui/SettingsRow";
import { termsStrings } from "@/features/terms/strings";
import { termsUrl } from "@/features/terms/terms";
import { showMessage } from "@/lib/dialogs";
import { useLanguage, useStrings } from "@/lib/i18n/strings";

// Settings → Help & info: the terms of use (#174), in the app's language, under the privacy policy.
export function TermsRow() {
  const s = useStrings(termsStrings);
  const url = termsUrl(useLanguage());

  async function open() {
    try {
      await Linking.openURL(url);
    } catch {
      showMessage(s.couldNotOpenPage, url);
    }
  }

  return (
    <SettingsRow title={s.settingsRow} accessory="external" onPress={open} accessibilityRole="link" accessibilityHint={s.opensInBrowser} />
  );
}
