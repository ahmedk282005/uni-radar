import { Alert } from "react-native";

import { commonStrings } from "./i18n/common-strings";
import { strings } from "./i18n/strings";
import { IS_WEB } from "./platform";

type Confirmation = {
  title: string;
  message: string;
  confirmLabel: string;
  isDestructive?: boolean;
  onConfirm: () => void;
};

// React Native's Alert shows nothing on the web (no buttons, so nothing could ever be
// confirmed there). The browser's own dialogs stand in.
export function confirmAction({ title, message, confirmLabel, isDestructive, onConfirm }: Confirmation): void {
  if (IS_WEB) {
    if (window.confirm(`${title}\n\n${message}`)) {
      onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: strings(commonStrings).cancel, style: "cancel" },
    { text: confirmLabel, style: isDestructive ? "destructive" : "default", onPress: onConfirm },
  ]);
}

export function showMessage(title: string, message: string): void {
  if (IS_WEB) {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
