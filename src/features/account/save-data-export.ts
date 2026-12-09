import { Directory, File, Paths } from "expo-file-system";
import { Platform, Share } from "react-native";

// Puts the "Download my data" file (#162) where the person wants it, with what already ships
// inside the app (expo-file-system and React Native's share sheet), so no new native module and
// no new APK:
//   - iPhone: the share sheet with the file ("Save to Files", AirDrop, Mail, …);
//   - Android: the phone's folder picker (Downloads, Drive, …), and the file is saved there.
//     Android's share sheet only takes text from React Native, not a file.
// The copy in the app's cache is deleted again right after: the file is the person's, not ours.

export type SaveOutcome = "saved" | "shared" | "canceled";

export async function saveDataExport(fileName: string, text: string): Promise<SaveOutcome> {
  if (Platform.OS === "android") {
    return saveToPickedFolder(fileName, text);
  }
  return shareFile(fileName, text);
}

async function saveToPickedFolder(fileName: string, text: string): Promise<SaveOutcome> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    // Closing the picker rejects; nothing was written, so there's nothing to report.
    return "canceled";
  }
  const file = folder.createFile(fileName, "application/json");
  await file.write(text);
  return "saved";
}

async function shareFile(fileName: string, text: string): Promise<SaveOutcome> {
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(text);
  try {
    const result = await Share.share({ url: file.uri });
    return result.action === Share.dismissedAction ? "canceled" : "shared";
  } finally {
    file.delete();
  }
}
