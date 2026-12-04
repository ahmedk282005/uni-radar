import { Platform } from "react-native";

// The web version is for iPhones until the iOS app exists: it has no background location, so
// automatic status comes from Apple Shortcuts instead (src/features/status-link).
export const IS_WEB = Platform.OS === "web";
