import {
  RECHECK_ON_OPEN_MS,
  RECHECK_OTHERWISE_MS,
  RECHECK_WHILE_AT_UNI_MS,
  shouldReRegister,
} from "./recheck-policy";

const NOW = new Date("2026-12-03T10:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);

describe("shouldReRegister", () => {
  it("checks on every background run while at uni", () => {
    expect(shouldReRegister("at_uni", ago(RECHECK_WHILE_AT_UNI_MS), NOW)).toBe(true);
    expect(shouldReRegister("at_uni", ago(RECHECK_WHILE_AT_UNI_MS - 1), NOW)).toBe(false);
  });

  it("checks rarely otherwise", () => {
    expect(shouldReRegister("not_at_uni", ago(RECHECK_OTHERWISE_MS - 1), NOW)).toBe(false);
    expect(shouldReRegister(null, ago(RECHECK_OTHERWISE_MS), NOW)).toBe(true);
  });

  it("checks when it never has", () => {
    expect(shouldReRegister("not_at_uni", null, NOW)).toBe(true);
  });

  it("accepts a custom gap (opening the app)", () => {
    expect(shouldReRegister("not_at_uni", ago(RECHECK_ON_OPEN_MS), NOW, RECHECK_ON_OPEN_MS)).toBe(true);
    expect(shouldReRegister("not_at_uni", ago(1000), NOW, RECHECK_ON_OPEN_MS)).toBe(false);
  });
});
