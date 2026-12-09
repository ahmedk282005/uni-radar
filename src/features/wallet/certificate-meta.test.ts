import { certificateFileLabel, looksLikePdf } from "./certificate-meta";

// The real one opens SQLite, which jest has no native module for; the texts read the language
// preference from local storage.
jest.mock("@/lib/install-local-storage", () => ({}));

describe("looksLikePdf", () => {
  it("recognises the %PDF- start of every PDF", () => {
    expect(looksLikePdf(new TextEncoder().encode("%PDF-1.7\n…"))).toBe(true);
  });

  it("refuses other files, also short ones", () => {
    expect(looksLikePdf(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toBe(false); // PNG
    expect(looksLikePdf(new TextEncoder().encode("%PD"))).toBe(false);
  });
});

describe("certificateFileLabel", () => {
  it("turns the file name into readable words", () => {
    expect(certificateFileLabel("Immatrikulationsbescheinigung_WiSe_2026.pdf")).toBe(
      "Immatrikulationsbescheinigung WiSe 2026",
    );
  });

  it("has a label for a file without a name", () => {
    expect(certificateFileLabel(".pdf")).toBe("PDF file");
  });
});
