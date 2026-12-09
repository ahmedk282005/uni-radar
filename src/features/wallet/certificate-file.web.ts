import { strings } from "@/lib/i18n/strings";

import {
  forgetCertificateMeta,
  looksLikePdf,
  MAX_CERTIFICATE_BYTES,
  notAPdfMessage,
  saveCertificateMeta,
  tooBigMessage,
  type SaveOutcome,
  type ShowOutcome,
} from "./certificate-meta";
import { walletStrings } from "./strings";

// The web version (iPhones until the app is out): the browser picks the file, keeps it in its
// own database on this phone (IndexedDB, which holds files; localStorage only holds a few MB of
// text) and opens it in a new tab, where Safari's PDF viewer shows it. Nothing is uploaded.

const DB_NAME = "uni-radar-wallet";
const STORE = "files";
const KEY = "certificate";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

// The browser's file picker, limited to PDFs. Resolves null when it's closed without a file.
function chooseFile(): Promise<globalThis.File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,.pdf";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

// Made when the Wallet opens, so "Show" can open the tab right inside the tap: browsers block
// tabs opened later, after waiting for the database.
let preparedUrl: string | null = null;

function forgetPreparedUrl() {
  if (preparedUrl !== null) {
    URL.revokeObjectURL(preparedUrl);
    preparedUrl = null;
  }
}

export async function pickCertificate(userId: string): Promise<SaveOutcome> {
  const file = await chooseFile();
  if (file === null) {
    return { status: "canceled" };
  }
  if (file.size > MAX_CERTIFICATE_BYTES) {
    return { status: "error", message: tooBigMessage() };
  }
  try {
    const firstBytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (!looksLikePdf(firstBytes)) {
      return { status: "error", message: notAPdfMessage() };
    }
    const blob = new Blob([await file.arrayBuffer()], { type: "application/pdf" });
    await withStore("readwrite", (store) => store.put(blob, KEY));
    forgetPreparedUrl();
    preparedUrl = URL.createObjectURL(blob);
    const meta = { userId, fileName: file.name, addedAt: new Date().toISOString() };
    saveCertificateMeta(meta);
    return { status: "saved", meta };
  } catch {
    return { status: "error", message: strings(walletStrings).couldNotSaveWeb };
  }
}

export async function prepareCertificate(): Promise<void> {
  if (preparedUrl !== null) {
    return;
  }
  const blob = await withStore<Blob | undefined>("readonly", (store) => store.get(KEY));
  if (blob !== undefined) {
    preparedUrl = URL.createObjectURL(blob);
  }
}

export async function showCertificate(): Promise<ShowOutcome> {
  if (preparedUrl === null) {
    return { ok: false, message: strings(walletStrings).pdfGoneWeb };
  }
  const opened = window.open(preparedUrl, "_blank");
  if (opened === null) {
    return { ok: false, message: strings(walletStrings).popupBlocked };
  }
  return { ok: true };
}

export async function removeCertificate(): Promise<void> {
  forgetCertificateMeta();
  forgetPreparedUrl();
  await withStore("readwrite", (store) => store.delete(KEY));
}
