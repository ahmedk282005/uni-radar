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
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { friendStrings } from "./strings";
import { useTheme } from "@/theme/ThemeProvider";

import { validateFriendCode } from "./friend-errors";
import { friendLink } from "./friend-link";
import { useMyFriends } from "./MyFriendsProvider";
import { shareFriendLink } from "./share-friend-link";

type Message = { text: string; isError: boolean };

// "Add a friend" (#97): your own code to give away (big, as a QR and as a link), and a field for
// theirs. No search by name: a stranger can't find you, and a new code ends the old one.
export function AddFriendSheet({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const s = useStrings(friendStrings);
  const common = useStrings(commonStrings);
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
        setCodeError(e instanceof Error ? e.message : strings(friendStrings).couldNotLoadCode);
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
      setCodeError(e instanceof Error ? e.message : strings(friendStrings).couldNotLoadCode);
    }
  }

  async function share(code: string) {
    const outcome = await shareFriendLink(code);
    setShareNote(outcome === "copied" ? s.linkCopied : null);
  }

  function confirmNewCode() {
    confirmAction({
      title: s.newCodeTitle,
      message: s.newCodeMessage,
      confirmLabel: s.newCode,
      onConfirm: handleNewCode,
    });
  }

  async function handleNewCode() {
    setIsRenewing(true);
    setShareNote(null);
    try {
      await renewMyCode();
      setShareNote(s.newCodeReady);
    } catch (e) {
      setShareNote(e instanceof Error ? e.message : common.somethingWentWrong);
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
            ? s.nowFriends(sent.displayName)
            : s.requestSentTo(sent.displayName),
        isError: false,
      });
    } catch (e) {
      haptic("error");
      setMessage({ text: e instanceof Error ? e.message : common.somethingWentWrong, isError: true });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <Sheet isOpen={isOpen} onClose={close} title={s.addAFriend}>
      <AppText variant="label" style={styles.label}>
        {s.yourFriendCode}
      </AppText>
      <View style={styles.mine}>
        {myCode === null ? (
          <View style={[styles.placeholder, { height: qrSize }]}>
            {codeError === null ? (
              <ActivityIndicator color={colors.primary} accessibilityLabel={s.loadingYourCode} />
            ) : (
              <>
                <AppText variant="caption" style={styles.center}>
                  {codeError}
                </AppText>
                <Button title={common.retry} variant="plain" onPress={retryCode} />
              </>
            )}
          </View>
        ) : (
          <>
            <AppText
              style={[styles.code, { color: colors.primary }]}
              selectable
              accessibilityLabel={s.yourFriendCodeLabel(myCode.split("").join(" "))}
            >
              {myCode}
            </AppText>
            <QrCode value={friendLink(myCode)} size={qrSize} accessibilityLabel={s.qrOfLink} />
            <View style={styles.row}>
              <Button title={s.shareLink} onPress={() => share(myCode)} style={styles.flex} />
              <Button
                title={s.newCode}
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
        {s.orEnterTheirCode}
      </AppText>
      <View style={styles.row}>
        <TextField
          style={styles.field}
          placeholder={s.codePlaceholder}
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
          accessibilityLabel={s.theirCode}
        />
        <Button title={s.send} onPress={() => send()} loading={isSending} />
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
        {s.theyDecide}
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
