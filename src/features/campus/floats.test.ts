import {
  makeFloats,
  MAX_FLOATS_ON_SCREEN,
  MAX_TAPS_PER_MESSAGE,
  parseFloatMessage,
  SEND_EVERY_MS,
  STAGGER_MS,
  TapBatcher,
} from "./floats";

describe("parseFloatMessage", () => {
  it("accepts an avatar from the list and a number of taps", () => {
    expect(parseFloatMessage({ avatar: "🦊", taps: 3 })).toEqual({ avatar: "🦊", taps: 3 });
  });

  it("keeps the taps within limits", () => {
    expect(parseFloatMessage({ avatar: "🦊", taps: 500 })).toEqual({ avatar: "🦊", taps: MAX_TAPS_PER_MESSAGE });
    expect(parseFloatMessage({ avatar: "🦊", taps: 2.7 })).toEqual({ avatar: "🦊", taps: 2 });
    expect(parseFloatMessage({ avatar: "🦊", taps: 0 })).toBeNull();
    expect(parseFloatMessage({ avatar: "🦊", taps: -1 })).toBeNull();
    expect(parseFloatMessage({ avatar: "🦊", taps: Number.POSITIVE_INFINITY })).toBeNull();
    expect(parseFloatMessage({ avatar: "🦊", taps: "3" })).toBeNull();
  });

  it("refuses anything that isn't one of the avatars, so nobody can make phones show text", () => {
    expect(parseFloatMessage({ avatar: "hello", taps: 1 })).toBeNull();
    expect(parseFloatMessage({ avatar: "😀", taps: 1 })).toBeNull();
    expect(parseFloatMessage({ taps: 1 })).toBeNull();
    expect(parseFloatMessage(null)).toBeNull();
    expect(parseFloatMessage("🦊")).toBeNull();
  });
});

describe("makeFloats", () => {
  const half = () => 0.5;

  it("makes one float per tap, staggered, with keys counting up", () => {
    const floats = makeFloats({ avatar: "🐼", taps: 3 }, 0, 10, half);
    expect(floats.map((f) => f.key)).toEqual([10, 11, 12]);
    expect(floats.map((f) => f.delayMs)).toEqual([0, STAGGER_MS, 2 * STAGGER_MS]);
    expect(floats.every((f) => f.avatar === "🐼")).toBe(true);
  });

  it("never goes past the most floats on screen", () => {
    expect(makeFloats({ avatar: "🐼", taps: 5 }, MAX_FLOATS_ON_SCREEN - 2, 0, half)).toHaveLength(2);
    expect(makeFloats({ avatar: "🐼", taps: 5 }, MAX_FLOATS_ON_SCREEN, 0, half)).toHaveLength(0);
  });

  it("starts floats inside the area and sways only a little", () => {
    for (const r of [0, 0.999]) {
      const [float] = makeFloats({ avatar: "🐼", taps: 1 }, 0, 0, () => r);
      expect(float.x).toBeGreaterThanOrEqual(0);
      expect(float.x).toBeLessThanOrEqual(1);
      expect(Math.abs(float.sway)).toBeLessThanOrEqual(20);
    }
  });
});

describe("TapBatcher", () => {
  function setUp() {
    let time = 1000;
    let pending: { run: () => void; at: number } | null = null;
    const sent: number[] = [];
    const batcher = new TapBatcher(
      (taps) => sent.push(taps),
      () => time,
      (run, ms) => {
        pending = { run, at: time + ms };
        return 1 as unknown as ReturnType<typeof setTimeout>;
      },
      () => {
        pending = null;
      },
    );
    const advance = (ms: number) => {
      time += ms;
      if (pending !== null && pending.at <= time) {
        const { run } = pending;
        pending = null;
        run();
      }
    };
    return { batcher, sent, advance, hasTimer: () => pending !== null };
  }

  it("sends the first tap at once", () => {
    const { batcher, sent } = setUp();
    expect(batcher.tap()).toBe(true);
    expect(sent).toEqual([1]);
  });

  it("bundles taps that come right after into one message", () => {
    const { batcher, sent, advance } = setUp();
    batcher.tap();
    advance(50);
    batcher.tap();
    batcher.tap();
    batcher.tap();
    expect(sent).toEqual([1]);
    advance(SEND_EVERY_MS);
    expect(sent).toEqual([1, 3]);
  });

  it("drops taps beyond the most per message instead of queueing them", () => {
    const { batcher, sent, advance } = setUp();
    batcher.tap();
    const accepted = Array.from({ length: 20 }, () => batcher.tap()).filter(Boolean).length;
    expect(accepted).toBe(MAX_TAPS_PER_MESSAGE);
    advance(SEND_EVERY_MS);
    expect(sent).toEqual([1, MAX_TAPS_PER_MESSAGE]);
    // Nothing left over afterwards.
    advance(SEND_EVERY_MS * 3);
    expect(sent).toEqual([1, MAX_TAPS_PER_MESSAGE]);
  });

  it("never sends more than one message per interval, however fast it's tapped", () => {
    const { batcher, sent, advance } = setUp();
    for (let i = 0; i < 100; i++) {
      batcher.tap();
      advance(20);
    }
    // 2 seconds of tapping: about 2000 / SEND_EVERY_MS messages, plus the first one.
    expect(sent.length).toBeLessThanOrEqual(Math.ceil(2000 / SEND_EVERY_MS) + 1);
    expect(sent.every((taps) => taps <= MAX_TAPS_PER_MESSAGE)).toBe(true);
  });

  it("sends at once again after a pause", () => {
    const { batcher, sent, advance } = setUp();
    batcher.tap();
    advance(SEND_EVERY_MS + 1);
    batcher.tap();
    expect(sent).toEqual([1, 1]);
  });

  it("drops unsent taps when stopped", () => {
    const { batcher, sent, advance, hasTimer } = setUp();
    batcher.tap();
    batcher.tap();
    batcher.stop();
    expect(hasTimer()).toBe(false);
    advance(SEND_EVERY_MS * 2);
    expect(sent).toEqual([1]);
  });
});
