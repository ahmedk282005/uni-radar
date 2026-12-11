// Which of the prompts that want to show gets its turn: the first in `order` (OneAtATime.tsx).
// An id that isn't in `order` never gets a turn, so a forgotten entry can't pile up cards again.
export function firstWanting(order: readonly string[], wanting: ReadonlySet<string>): string | null {
  return order.find((id) => wanting.has(id)) ?? null;
}
