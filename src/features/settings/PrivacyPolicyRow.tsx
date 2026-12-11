import { Linking } from "react-native";

import { SettingsRow } from "@/components/ui/SettingsRow";
import { showMessage } from "@/lib/dialogs";
import { useLanguage, useStrings } from "@/lib/i18n/strings";

import { privacyPolicyUrl } from "./privacy-policy";
import { settingsStrings } from "./strings";

// Settings → Help & info: the privacy policy (#156), in the app's language. It replaced the
// PayPal donation row (owner, Dec 9): without donations a friends-only app needs no Impressum.
export function PrivacyPolicyRow() {
  const s = useStrings(settingsStrings);
  const url = privacyPolicyUrl(useLanguage());

  async function open() {
    try {
      await Linking.openURL(url);
    } catch {
      showMessage(s.couldNotOpenPage, url);
    }
  }

  return (
    <SettingsRow title={s.privacyPolicy} accessory="external" onPress={open} accessibilityRole="link" accessibilityHint={s.opensInBrowser} />
  );
}
