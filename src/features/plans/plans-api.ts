import { parseTimestamp } from "@/features/presence/member-from-row";
import { supabase } from "@/lib/supabase";

import type { Plan, PlanAnswer } from "./types";

type PlanRow = {
  id: number;
  group_id: number;
  created_by: string;
  title: string;
  starts_at: string;
  plan_answers: { user_id: string; answer: PlanAnswer }[];
};

export const MAX_PLAN_TITLE_LENGTH = 40;

// Current plans of the given groups with their answers. RLS only returns plans of the user's
// groups that haven't expired.
export async function fetchPlans(groupIds: number[]): Promise<Plan[]> {
  if (groupIds.length === 0) {
    return [];
  }
  const { data, error } = await supabase
    .from("plans")
    .select("id, group_id, created_by, title, starts_at, plan_answers(user_id, answer)")
    .in("group_id", groupIds)
    .overrideTypes<PlanRow[], { merge: false }>();

  if (error || data === null) {
    throw new Error("Couldn't load plans. Check your connection and try again.");
  }
  return data.map((row) => ({
    id: row.id,
    groupId: row.group_id,
    createdBy: row.created_by,
    title: row.title,
    startsAt: parseTimestamp(row.starts_at),
    answers: row.plan_answers.map((a) => ({ userId: a.user_id, answer: a.answer })),
  }));
}

function messageFor(code: string | undefined, fallback: string): string {
  if (code === "22023") {
    return "A plan must be for today.";
  }
  if (code === "42501") {
    return "This plan is over, or you're no longer in that group.";
  }
  return fallback;
}

export async function createPlan(groupId: number, title: string, startsAt: Date): Promise<void> {
  const { data, error } = await supabase.rpc("create_plan", {
    target_group_id: groupId,
    plan_title: title.trim().slice(0, MAX_PLAN_TITLE_LENGTH),
    plan_starts_at: startsAt.toISOString(),
  });
  if (error) {
    throw new Error(messageFor(error.code, "Couldn't post the plan. Check your connection and try again."));
  }
  if (typeof data === "number") {
    // Not awaited: the plan is posted either way, and a notification that couldn't go out
    // (offline, server busy) isn't worth an error message.
    notifyGroup(data).catch(() => {});
  }
}

// Tells the rest of the group about a new plan by push notification (#24). The server decides
// who gets it (only phones with notifications on) and sends each plan once.
async function notifyGroup(planId: number): Promise<void> {
  await supabase.functions.invoke("plan-notify", { method: "POST", body: { planId } });
}

export async function answerPlan(planId: number, answer: PlanAnswer): Promise<void> {
  const { error } = await supabase.rpc("answer_plan", { target_plan_id: planId, plan_answer: answer });
  if (error) {
    throw new Error(messageFor(error.code, "Couldn't save your answer. Check your connection and try again."));
  }
}

export async function deletePlan(planId: number): Promise<void> {
  const { error } = await supabase.rpc("delete_plan", { target_plan_id: planId });
  if (error) {
    throw new Error("Couldn't delete the plan. Check your connection and try again.");
  }
}
