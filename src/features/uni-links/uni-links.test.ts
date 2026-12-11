import { SOGO_URL, STUD_IP_MY_COURSES_URL, TUNE_URL, UNI_LINKS } from "./uni-links";

describe("UNI_LINKS", () => {
  it("opens Stud.IP on your courses, TUNE on its start page and SOGo for your email", () => {
    expect(UNI_LINKS.map((link) => [link.name, link.url])).toEqual([
      ["Stud.IP", "https://e-learning.tuhh.de/dispatch.php/my_courses"],
      ["TUNE", "https://tune.tuhh.de/"],
      ["SOGo", "https://sogo.tuhh.de/"],
    ]);
    expect(STUD_IP_MY_COURSES_URL).toBe(UNI_LINKS[0].url);
    expect(TUNE_URL).toBe(UNI_LINKS[1].url);
    expect(SOGO_URL).toBe(UNI_LINKS[2].url);
  });

  it("only links to TUHH over https", () => {
    for (const link of UNI_LINKS) {
      expect(new URL(link.url).protocol).toBe("https:");
      expect(new URL(link.url).hostname.endsWith(".tuhh.de")).toBe(true);
    }
  });
});
