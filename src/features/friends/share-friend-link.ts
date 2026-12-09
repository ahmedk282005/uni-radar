import { Share } from "react-native";

import { IS_WEB } from "@/lib/platform";

import { friendShareMessage } from "./friend-link";

// Opens the phone's share menu (WhatsApp, Signal, …) with the friend link. A laptop browser often
// has no share menu: there the message is copied instead, so the button always does something.
export async function shareFriendLink(code: string): Promise<"shared" | "copied" | "failed"> {
  const message = friendShareMessage(code);
  if (IS_WEB && typeof navigator.share !== "function") {
    try {
      await navigator.clipboard.writeText(message);
      return "copied";
    } catch {
      return "failed";
    }
  }
  try {
    await Share.share({ message });
    return "shared";
  } catch {
    // Closing the share menu also lands here; the code is on screen and can be read out instead.
    return "failed";
  }
}
