import { hamburgHolidays, happyHourStart } from "./happy-hour";

describe("hamburgHolidays", () => {
  it("knows the Easter holidays of 2027", () => {
    const holidays = hamburgHolidays(2027);
    // Easter Sunday 2027 is March 28.
    for (const day of ["2027-03-26", "2027-03-29", "2027-05-06", "2027-05-17"]) {
      expect(holidays.has(day)).toBe(true);
    }
  });

  it("knows the fixed ones, Reformation Day included", () => {
    const holidays = hamburgHolidays(2027);
    for (const day of ["2027-01-01", "2027-05-01", "2027-10-03", "2027-10-31", "2027-12-25", "2027-12-26"]) {
      expect(holidays.has(day)).toBe(true);
    }
    expect(holidays.size).toBe(10);
  });

  it("gets Easter right in other years too", () => {
    // Good Friday: April 3, 2026 and April 14, 2028.
    expect(hamburgHolidays(2026).has("2026-04-03")).toBe(true);
    expect(hamburgHolidays(2028).has("2028-04-14")).toBe(true);
  });
});

describe("happyHourStart", () => {
  it("follows the week", () => {
    expect(happyHourStart("cafeteria", "2027-01-11")).toEqual([15, 15]); // Monday
    expect(happyHourStart("cafeteria", "2027-01-15")).toEqual([15, 15]); // Friday too (owner, Dec 11)
    expect(happyHourStart("insgruene", "2027-01-14")).toEqual([17, 45]); // Thursday
    expect(happyHourStart("insgruene", "2027-01-16")).toBeNull(); // Saturday
  });

  it("is closed on holidays and during the Christmas break", () => {
    expect(happyHourStart("cafeteria", "2027-03-26")).toBeNull(); // Good Friday
    expect(happyHourStart("insgruene", "2027-01-01")).toBeNull();
    expect(happyHourStart("cafeteria", "2026-12-28")).toBeNull();
    expect(happyHourStart("cafeteria", "2027-01-04")).toEqual([15, 15]); // open again
  });
});
