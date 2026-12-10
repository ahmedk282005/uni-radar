import { confirmAction, showMessage } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { strings } from "@/lib/i18n/strings";

import { blockPerson } from "./safety-api";
import { safetyStrings } from "./strings";

// "Block Lena?" with what it changes (#173), then blocks. `onBlocked` lets the screen reload
// (the friendship is gone).
export function confirmBlock(personId: string, name: string, onBlocked: () => void): void {
  const s = strings(safetyStrings);
  confirmAction({
    title: s.blockTitle(name),
    message: s.blockMessage(name),
    confirmLabel: s.block,
    isDestructive: true,
    onConfirm: () => {
      blockPerson(personId)
        .then(() => {
          haptic("success");
          onBlocked();
        })
        .catch((e: unknown) => {
          haptic("error");
          showMessage(s.blockTitle(name), e instanceof Error ? e.message : s.blockError);
        });
    },
  });
}
