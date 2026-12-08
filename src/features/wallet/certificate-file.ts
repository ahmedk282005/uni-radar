import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import {
  forgetCertificateMeta,
  looksLikePdf,
  MAX_CERTIFICATE_BYTES,
  NOT_A_PDF_MESSAGE,
  saveCertificateMeta,
  TOO_BIG_MESSAGE,
  type SaveOutcome,
  type ShowOutcome,
} from "./certificate-meta";

// Phones (Android and the iPhone app): expo-file-system, which already ships inside the app
// (a dependency of expo), picks the PDF, keeps a copy in the app's private storage and opens
// it in the phone's own PDF viewer. So no new native module, and no PDF code of our own.
// The web version has its own file: certificate-file.web.ts.

const PDF = "application/pdf";

// One file in the app's own storage, which other apps can't read; replaced when a new one is
// picked, deleted when the app is uninstalled.
function certificateFile(): File {
  return new File(Paths.document, "wallet-certificate.pdf");
}

export async function pickCertificate(userId: string): Promise<SaveOutcome> {
  const picked = await File.pickFileAsync({ mimeTypes: [PDF] });
  if (picked.canceled) {
    return { status: "canceled" };
  }
  const source = picked.result;
  try {
    if ((source.size ?? 0) > MAX_CERTIFICATE_BYTES) {
      return { status: "error", message: TOO_BIG_MESSAGE };
    }
    // Read and written ourselves rather than copied: the picked file may be a document from
    // another app (Android's content:// address), which this reads like any other file.
    const bytes = await source.bytes();
    if (!looksLikePdf(bytes)) {
      return { status: "error", message: NOT_A_PDF_MESSAGE };
    }
    const target = certificateFile();
    target.create({ overwrite: true });
    await target.write(bytes);
    const meta = { userId, fileName: source.name, addedAt: new Date().toISOString() };
    saveCertificateMeta(meta);
    return { status: "saved", meta };
  } catch {
    return { status: "error", message: "Couldn't save the PDF. Try again." };
  }
}

// Phones need nothing loaded ahead (the web version does).
export async function prepareCertificate(): Promise<void> {}

// Opens the PDF full screen: iPhones in Quick Look, Android in the PDF app the phone has (Google
// Drive or Files on most phones), so zooming and paging work like everywhere else.
export async function showCertificate(): Promise<ShowOutcome> {
  const file = certificateFile();
  if (!file.exists) {
    return { ok: false, message: "The PDF isn't on this phone any more. Add it again." };
  }
  try {
    if (!(await file.canPreview({ mimeType: PDF }))) {
      return {
        ok: false,
        message:
          Platform.OS === "android"
            ? "Your phone has no app that opens PDFs. Install one (for example Google Drive), then try again."
            : "This phone can't show the PDF.",
      };
    }
    await file.preview({ mimeType: PDF, title: "Enrollment certificate" });
    return { ok: true };
  } catch {
    return { ok: false, message: "Couldn't open the PDF. Try again." };
  }
}

export async function removeCertificate(): Promise<void> {
  forgetCertificateMeta();
  const file = certificateFile();
  if (file.exists) {
    file.delete();
  }
}
