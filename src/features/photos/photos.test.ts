import { photoLookup, photoPath, photoUrl, photoVersions, sameVersions } from "./photos";

const API = "http://127.0.0.1:54321";
const connection = { apiUrl: API, publishableKey: "sb_publishable_xxxx", accessToken: "token-1" };
const rows = [
  { user_id: "u-lena", updated_at: "2026-12-11T08:00:00+00:00" },
  { user_id: "u-jonas", updated_at: "2026-12-10T20:15:00+00:00" },
];

describe("profile photo addresses", () => {
  it("keeps one fixed file per person", () => {
    expect(photoPath("u-lena")).toBe("u-lena/photo.jpg");
  });

  it("asks the private (signed-in) download address, with the version against stale caches", () => {
    expect(photoUrl(API, "u-lena", "2026-12-11T08:00:00+00:00")).toBe(
      `${API}/storage/v1/object/authenticated/avatars/u-lena/photo.jpg?v=2026-12-11T08%3A00%3A00%2B00%3A00`,
    );
  });
});

describe("photoLookup", () => {
  it("gives a photo only to people who have one", () => {
    const lookup = photoLookup(photoVersions(rows), connection);
    expect(lookup("u-lena")).toEqual({
      uri: photoUrl(API, "u-lena", rows[0].updated_at),
      headers: { apikey: "sb_publishable_xxxx", Authorization: "Bearer token-1" },
      cacheKey: "photo-u-lena-2026-12-11T08:00:00+00:00",
    });
    expect(lookup("u-stranger")).toBeNull();
  });

  it("hands out the same object every time, so images don't reload", () => {
    const lookup = photoLookup(photoVersions(rows), connection);
    expect(lookup("u-jonas")).toBe(lookup("u-jonas"));
  });

  it("gives a new cache key when someone changes their photo", () => {
    const before = photoLookup(photoVersions(rows), connection)("u-lena");
    const after = photoLookup(photoVersions([{ user_id: "u-lena", updated_at: "2026-12-11T09:00:00+00:00" }]), connection)("u-lena");
    expect(after?.cacheKey).not.toBe(before?.cacheKey);
  });

  it("shows no photos when signed out", () => {
    expect(photoLookup(photoVersions(rows), null)("u-lena")).toBeNull();
  });
});

describe("sameVersions", () => {
  it("notices added, removed and changed photos", () => {
    const base = photoVersions(rows);
    expect(sameVersions(base, photoVersions([...rows].reverse()))).toBe(true);
    expect(sameVersions(base, photoVersions(rows.slice(1)))).toBe(false);
    expect(sameVersions(base, photoVersions([rows[0], { ...rows[1], updated_at: "later" }]))).toBe(false);
  });
});
