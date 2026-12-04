import { DOWNLOAD_PAGE_URL, inviteMessage } from "./share-invite";

describe("inviteMessage", () => {
  it("names the group, links the download page and gives the code", () => {
    const message = inviteMessage({ id: 1, name: "Mathe II", inviteCode: "ABC234" });
    expect(message).toContain('"Mathe II"');
    expect(message).toContain(DOWNLOAD_PAGE_URL);
    expect(message).toContain("ABC234");
  });
});
