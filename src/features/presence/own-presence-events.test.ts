import { notifyOwnPresenceSaved, onOwnPresenceSaved } from "./own-presence-events";

describe("own presence events", () => {
  it("calls every listener until it stops listening", () => {
    const first = jest.fn();
    const second = jest.fn();
    const stopFirst = onOwnPresenceSaved(first);
    const stopSecond = onOwnPresenceSaved(second);

    notifyOwnPresenceSaved();
    stopFirst();
    notifyOwnPresenceSaved();
    stopSecond();
    notifyOwnPresenceSaved();

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(2);
  });

  it("keeps going when a listener throws", () => {
    const failing = jest.fn(() => {
      throw new Error("reload failed");
    });
    const after = jest.fn();
    const stopFailing = onOwnPresenceSaved(failing);
    const stopAfter = onOwnPresenceSaved(after);

    expect(() => notifyOwnPresenceSaved()).not.toThrow();
    expect(after).toHaveBeenCalledTimes(1);

    stopFailing();
    stopAfter();
  });
});
