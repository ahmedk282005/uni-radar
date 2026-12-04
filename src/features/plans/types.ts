export type PlanAnswer = "in" | "out";

// A plan posted to one group ("Mensa at 12:00"), with everyone's answers so far.
export type Plan = {
  id: number;
  groupId: number;
  createdBy: string;
  title: string;
  startsAt: Date;
  answers: { userId: string; answer: PlanAnswer }[];
};
