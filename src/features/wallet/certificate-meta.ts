import "@/lib/install-local-storage";
import { strings } from "@/lib/i18n/strings";

import { walletStrings } from "./strings";

// The enrollment certificate (Immatrikulationsbescheinigung) lives on this phone only, like the
// library card: the PDF in the app's own storage (certificate-file.ts), these few details next to
// the library card in local storage. Per account, removed with "Delete account".
const META_KEY = "uni-radar.wallet.certificate";

// A certificate is one or two pages, usually well under 1 MB. The limit keeps a wrong pick (a
// scanned book) from filling the phone or the browser's storage.
export const MAX_CERTIFICATE_BYTES = 10 * 1024 * 1024;

export type CertificateMeta = {
  userId: string;
  // The file's own name, e.g. "Immatrikulationsbescheinigung_WiSe_2026.pdf".
  fileName: string;
  addedAt: string;
};

export type SaveOutcome =
  | { status: "saved"; meta: CertificateMeta }
  | { status: "canceled" }
  | { status: "error"; message: string };

export type ShowOutcome = { ok: true } | { ok: false; message: string };

export function tooBigMessage(): string {
  return strings(walletStrings).tooBig;
}

export function notAPdfMessage(): string {
  return strings(walletStrings).notAPdf;
}

export function loadCertificateMeta(userId: string): CertificateMeta | null {
  const stored = localStorage.getItem(META_KEY);
  if (stored === null) {
    return null;
  }
  try {
    const meta = JSON.parse(stored) as CertificateMeta;
    return meta.userId === userId ? meta : null;
  } catch {
    return null;
  }
}

export function saveCertificateMeta(meta: CertificateMeta): void {
  localStorage.setItem(META_KEY, JSON.stringify(meta));
}

export function forgetCertificateMeta(): void {
  localStorage.removeItem(META_KEY);
}

// Every PDF starts with "%PDF-". Checked on the file itself, because a picker's file type
// filter is only a hint (Android's can be switched to "all files").
export function looksLikePdf(firstBytes: Uint8Array): boolean {
  const signature = [0x25, 0x50, 0x44, 0x46, 0x2d];
  return signature.every((byte, index) => firstBytes[index] === byte);
}

// Some Android file pickers (e.g. "Recent" or "Downloads" on Samsung phones) give the file's
// id instead of its name: "document:178605", "msf:42", or "raw:" with the file's path.
const ANDROID_DOCUMENT_ID = /^[a-z]+:/i;

// The file name as a readable line under the card's title: without ".pdf", underscores as
// spaces, so a long name can wrap between words instead of in the middle of one. "PDF file"
// when there's no real name to show.
export function certificateFileLabel(fileName: string): string {
  const name = ANDROID_DOCUMENT_ID.test(fileName) ? (fileName.split("/").pop() ?? "") : fileName;
  const label = ANDROID_DOCUMENT_ID.test(name) ? "" : name.replace(/\.pdf$/i, "").replace(/[_]+/g, " ").trim();
  return label.length > 0 ? label : strings(walletStrings).pdfFile;
}
