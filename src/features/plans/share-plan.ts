import { Share } from "react-native";

import type { Group } from "@/features/groups/types";

import { planInviteMessage } from "./plan-invite";
import type { Plan } from "./types";

// Opens the phone's share menu (WhatsApp, Signal, …) with the plan and how to join (#225).
export async function sharePlan(plan: Plan, group: Group): Promise<void> {
  try {
    await Share.share({ message: planInviteMessage(plan, group) });
  } catch {
    // Nothing to tell the user: closing the share menu isn't an error worth a message.
  }
}
