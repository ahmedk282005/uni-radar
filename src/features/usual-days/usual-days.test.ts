import { parseUsualDays, toggleDay, usualDaysSpoken, usualDaysText } from "./usual-days";

describe("parseUsualDays", () => {
  it("keeps weekdays, sorted, each once", () => {
    expect(parseUsualDays([4, 2, 4])).toEqual([2, 4]);
  });

  it("drops anything that isn't a weekday", () => {
    expect(parseUsualDays([0, 6, "1", null, 3])).toEqual([3]);
  });

  it("treats a missing value as not set", () => {
    expect(parseUsualDays(undefined)).toEqual([]);
    expect(parseUsualDays(null)).toEqual([]);
  });
});

describe("toggleDay", () => {
  it("adds a day in weekday order", () => {
    expect(toggleDay([4], 2)).toEqual([2, 4]);
  });

  it("takes a picked day away", () => {
    expect(toggleDay([2, 4], 4)).toEqual([2]);
  });
});

describe("usualDaysText", () => {
  it("lists short day names", () => {
    expect(usualDaysText([2, 4])).toBe("Usually Tue, Thu");
    expect(usualDaysText([1])).toBe("Usually Mon");
  });

  it("says every weekday for all five", () => {
    expect(usualDaysText([1, 2, 3, 4, 5])).toBe("Usually every weekday");
  });

  it("says nothing when none are picked", () => {
    expect(usualDaysText([])).toBeNull();
  });
});

describe("usualDaysSpoken", () => {
  it("uses whole day names for screen readers", () => {
    expect(usualDaysSpoken([2, 4])).toBe("Usually at uni on Tuesday and Thursday");
    expect(usualDaysSpoken([1, 3, 5])).toBe("Usually at uni on Monday, Wednesday and Friday");
    expect(usualDaysSpoken([3])).toBe("Usually at uni on Wednesday");
    expect(usualDaysSpoken([1, 2, 3, 4, 5])).toBe("Usually at uni every weekday");
    expect(usualDaysSpoken([])).toBeNull();
  });
});
