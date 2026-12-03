import { withTimeout } from "./with-timeout";

describe("withTimeout", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("passes the result through when it's fast enough", async () => {
    await expect(withTimeout(Promise.resolve(42), 1000, "too slow")).resolves.toBe(42);
  });

  it("passes errors through", async () => {
    await expect(withTimeout(Promise.reject(new Error("boom")), 1000, "too slow")).rejects.toThrow("boom");
  });

  it("gives up after the time limit", async () => {
    const never = new Promise<number>(() => {});
    const result = withTimeout(never, 1000, "too slow");
    jest.advanceTimersByTime(1000);
    await expect(result).rejects.toThrow("too slow");
  });
});
