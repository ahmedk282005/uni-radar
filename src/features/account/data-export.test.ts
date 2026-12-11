import { asDataExport, exportFileName, exportFileText, orderExport, withProfilePhoto } from "./data-export";

describe("orderExport", () => {
  it("puts the known sections in reading order", () => {
    const fromDatabase = { groups: [], account: { email: "a@test.local" }, format: "campus-radar-data-export", feedback: [] };
    expect(Object.keys(orderExport(fromDatabase))).toEqual(["format", "account", "groups", "feedback"]);
  });

  it("keeps sections the app doesn't know yet, at the end", () => {
    const fromNewerDatabase = { surprise: 1, profile: { display_name: "A" } };
    expect(orderExport(fromNewerDatabase)).toEqual({ profile: { display_name: "A" }, surprise: 1 });
    expect(Object.keys(orderExport(fromNewerDatabase))).toEqual(["profile", "surprise"]);
  });

  it("drops nothing and leaves null sections in", () => {
    const data = { presence: null, status_link: null, pings_sent: [] };
    expect(orderExport(data)).toEqual(data);
  });
});

describe("exportFileText", () => {
  it("is indented JSON that reads back to the same data, ending in a newline", () => {
    const data = { format_version: 1, profile: { display_name: "Ä Ö" } };
    const text = exportFileText(data);
    expect(text.endsWith("}\n")).toBe(true);
    expect(text).toContain('\n  "profile": {\n    "display_name": "Ä Ö"\n  }');
    expect(JSON.parse(text)).toEqual(data);
  });
});

describe("exportFileName", () => {
  it("uses the phone's calendar day", () => {
    expect(exportFileName(new Date(2026, 11, 9, 0, 5))).toBe("campus-radar-data-2026-12-09.json");
    expect(exportFileName(new Date(2027, 0, 31, 23, 59))).toBe("campus-radar-data-2027-01-31.json");
  });
});

describe("asDataExport", () => {
  it("accepts a JSON object", () => {
    expect(asDataExport({ format: "campus-radar-data-export" })).toEqual({ format: "campus-radar-data-export" });
  });

  it("refuses anything else", () => {
    expect(asDataExport(null)).toBeNull();
    expect(asDataExport("text")).toBeNull();
    expect(asDataExport([1, 2])).toBeNull();
  });
});

describe("withProfilePhoto", () => {
  it("adds the photo itself, last in the file, so it doesn't hide the rest", () => {
    const data = withProfilePhoto(
      { format: "campus-radar-data-export", profile: { display_name: "Lena" } },
      { updatedAt: "2026-12-11T08:00:00+00:00", dataUri: "data:image/jpeg;base64,/9j/AAAA" },
    );
    const ordered = orderExport({ ...data, feedback: [] });
    expect(Object.keys(ordered).at(-1)).toBe("profile_photo");
    expect(ordered.profile_photo).toMatchObject({ updated_at: "2026-12-11T08:00:00+00:00", image: "data:image/jpeg;base64,/9j/AAAA" });
  });

  it("says there is no photo instead of leaving it out", () => {
    expect(withProfilePhoto({ format: "x" }, null)).toEqual({ format: "x", profile_photo: null });
  });
});
