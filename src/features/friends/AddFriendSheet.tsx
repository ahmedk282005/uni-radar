import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, useWindowDimensions, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { QrCode } from "@/components/ui/QrCode";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { INVITE_CODE_LENGTH } from "@/features/groups/invite-code";
import { ScanInviteButton } from "@/features/groups/ScanInviteButton";
import { confirmAction } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { useTheme } from "@/theme/ThemeProvider";

import { validateFriendCode } from "./friend-errors";
import { friendLink } from "./friend-link";
import { useMyFriends } from "./MyFriendsProvider";
import { shareFriendLink } from "./share-friend-link";

type Message = { text: string; isError: boolean };

// "Add a friend" (#97): your own code to give away (big, as a QR and as a link), and a field for
// theirs. No search by name: a stranger can't find you, and a new code ends the old one.
export function AddFriendSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { myCode, loadMyCode, renewMyCode, sendRequest } = useMyFriends();
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isRenewing, setIsRenewing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [theirCode, setTheirCode] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  // Scannable from arm's length, small enough to leave the field below in view.
  const qrSize = Math.min(width - 120, 200);

  // Your code is made the first time it's asked for, so only when the sheet opens.
  useEffect(() => {
    if (!isOpen || myCode !== null) {
      return;
    }
    let isCurrent = true;
    loadMyCode().catch((e: unknown) => {
      if (isCurrent) {
        setCodeError(e instanceof Error ? e.message : "Couldn't load your friend code.");
      }
    });
    return () => {
      isCurrent = false;
    };
    // loadMyCode is a new function every render; opening the sheet is what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, myCode]);

  function close() {
    setMessage(null);
    setShareNote(null);
    setCodeError(null);
    onClose();
  }

  async function retryCode() {
    setCodeError(null);
    try {
      await loadMyCode();
    } catch (e) {
      setCodeError(e instanceof Error ? e.message : "Couldn't load your friend code.");
    }
  }

  async function share(code: string) {
    const outcome = await shareFriendLink(code);
    setShareNote(outcome === "copied" ? "Link copied. Paste it into a chat." : null);
  }

  function confirmNewCode() {
    confirmAction({
      title: "Make a new friend code?",
      message: "Your current code and link stop working. Requests already sent stay, and so do your friends.",
      confirmLabel: "New code",
      onConfirm: handleNewCode,
    });
  }

  async function handleNewCode() {
    setIsRenewing(true);
    setShareNote(null);
    try {
      await renewMyCode();
      setShareNote("New code ready. The old one no longer works.");
    } catch (e) {
      setShareNote(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsRenewing(false);
    }
  }

  // `code` comes from the scanner; typing uses what's in the field.
  async function send(code: string = theirCode) {
    const problem = validateFriendCode(code);
    if (problem !== null) {
      setMessage({ text: problem, isError: true });
      return;
    }
    setIsSending(true);
    setMessage(null);
    try {
      const sent = await sendRequest(code);
      haptic("success");
      setTheirCode("");
      setMessage({
        text:
          sent.status === "accepted"
            ? `You and ${sent.displayName} are now friends.`
            : `Request sent to ${sent.displayName}. Not who you expected? Take it back in the Friends list.`,
        isError: false,
      });
    } catch (e) {
      haptic("error");
      setMessage({ text: e instanceof Error ? e.message : "Something went wrong.", isError: true });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Sheet isOpen={isOpen} onClose={close} title="Add a friend">
      <AppText variant="label" style={styles.label}>
        Your friend code
      </AppText>
      <View style={styles.mine}>
        {myCode === null ? (
          <View style={[styles.placeholder, { height: qrSize }]}>
            {codeError === null ? (
              <ActivityIndicator color={colors.primary} accessibilityLabel="Loading your friend code" />
            ) : (
              <>
                <AppText variant="caption" style={styles.center}>
                  {codeError}
                </AppText>
                <Button title="Try again" variant="plain" onPress={retryCode} />
              </>
            )}
          </View>
        ) : (
          <>
            <AppText
              style={[styles.code, { color: colors.primary }]}
              selectable
              accessibilityLabel={`Your friend code ${myCode.split("").join(" ")}`}
            >
              {myCode}
            </AppText>
            <QrCode value={friendLink(myCode)} size={qrSize} accessibilityLabel="QR code of your friend link" />
            <View style={styles.row}>
              <Button title="Share link" onPress={() => share(myCode)} style={styles.flex} />
              <Button
                title="New code"
                variant="secondary"
                onPress={confirmNewCode}
                loading={isRenewing}
                style={styles.flex}
              />
            </View>
            {shareNote !== null && (
              <AppText variant="caption" style={styles.center}>
                {shareNote}
              </AppText>
            )}
          </>
        )}
      </View>

      <AppText variant="label" style={styles.label}>
        Or enter their code
      </AppText>
      <View style={styles.row}>
        <TextField
          style={styles.field}
          placeholder="e.g. R4TN8K"
          value={theirCode}
          onChangeText={(text) => {
            setTheirCode(text);
            setMessage(null);
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          // A little room for spaces/dashes pasted from a chat; they are removed anyway.
          maxLength={INVITE_CODE_LENGTH + 4}
          onSubmitEditing={() => send()}
          accessibilityLabel="Your friend's code"
        />
        <Button title="Send" onPress={() => send()} loading={isSending} />
      </View>
      {/* Scanning sends at once: pointing the camera at a friend's code is the decision, like
          joining a group by scan. */}
      <ScanInviteButton
        target="friend"
        style={styles.scan}
        onCode={(code) => {
          setTheirCode(code);
          void send(code);
        }}
      />
      {message !== null && (
        <AppText variant="caption" tone={message.isError ? "danger" : "here"} style={styles.message}>
          {message.text}
        </AppText>
      )}
      <AppText variant="caption" style={styles.footnote}>
        They get a request and decide. Nothing is shared until they say yes.
      </AppText>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 8 },
  mine: { alignItems: "center", gap: 12, marginBottom: 20 },
  placeholder: { alignSelf: "stretch", alignItems: "center", justifyContent: "center", gap: 4 },
  code: { fontSize: 36, lineHeight: 44, fontWeight: "800", letterSpacing: 8, textAlign: "center" },
  center: { textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, alignSelf: "stretch" },
  flex: { flex: 1 },
  // minWidth 0: in the web version a text input keeps its built-in width and pushed "Send" out of
  // the sheet; this lets it shrink to the space next to the button.
  field: { flex: 1, minWidth: 0 },
  scan: { marginTop: 10 },
  message: { marginTop: 10 },
  footnote: { marginTop: 12 },
});
