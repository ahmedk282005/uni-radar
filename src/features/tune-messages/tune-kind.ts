// The `kind` in a TUNE message notification's data: a tap on it opens the Wallet, where the
// messages are (notification-actions.ts). Its own file so notification-actions.ts can import it
// without pulling in expo-notifications.
export const TUNE_KIND = "tune";
