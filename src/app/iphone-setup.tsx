import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, ScrollView, StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

import { useSession } from "@/features/auth/SessionProvider";
import {
  createStatusLinkToken,
  deleteStatusLinkToken,
  fetchStatusLinkCreatedAt,
  storedStatusLinkToken,
} from "@/features/status-link/status-link-api";
import { openShortcutsApp } from "@/features/status-link/open-shortcuts";
import { statusLinkUrl, type LinkStatus } from "@/features/status-link/status-link-url";
import { confirmAction } from "@/lib/dialogs";
import { useTheme } from "@/theme/ThemeProvider";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
// What friends type into the automation's location search. Apple Maps finds exactly one place
// for it, the TUHH canteen (Denickestraße 22), about 55 m from the middle of the campus circles
// in src/constants/campus.ts, so the circle starts in the right spot. Easier to type than the
// street address.
const CAMPUS_SEARCH = "Mensa Harburg";

// Automatic status on an iPhone without the app: two Apple Shortcuts automations open personal
// links (see supabase/functions/status-link). Web only for now; the iOS app replaces this later.
export default function IphoneSetup() {
  const { colors } = useTheme();
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const [token, setToken] = useState<string | null>(() =>
    userId === null ? null : storedStatusLinkToken(userId),
  );
  const [linkExists, setLinkExists] = useState<boolean | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    fetchStatusLinkCreatedAt()
      .then((createdAt) => setLinkExists(createdAt !== null))
      .catch((e: unknown) => setProblem(e instanceof Error ? e.message : "Something went wrong."));
  }, []);

  async function makeLinks() {
    if (userId === null) {
      return;
    }
    setIsWorking(true);
    setProblem(null);
    try {
      setToken(await createStatusLinkToken(userId));
      setLinkExists(true);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsWorking(false);
    }
  }

  async function turnOff() {
    setIsWorking(true);
    setProblem(null);
    try {
      await deleteStatusLinkToken();
      setToken(null);
      setLinkExists(false);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setIsWorking(false);
    }
  }

  // Links made on another device (or before signing out here) still work, but can't be shown:
  // the server only keeps a hash. Making new ones replaces them.
  const hasUnknownLinks = linkExists === true && token === null;

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <AppText variant="title" style={styles.title} accessibilityRole="header">
        Automatic status on iPhone
      </AppText>
      <AppText style={styles.paragraph}>
        The Shortcuts app on your iPhone can set you to "At uni" when you arrive at TUHH and "Not at
        uni" when you leave. Your iPhone checks where it is by itself; Campus Radar only gets "at uni"
        or "not at uni".
      </AppText>

      {problem !== null && (
        <AppText variant="caption" tone="danger" style={styles.problem}>
          {problem}
        </AppText>
      )}

      {linkExists === null && problem === null ? (
        <ActivityIndicator style={styles.spinner} color={colors.primary} />
      ) : token === null ? (
        <Card style={styles.box}>
          <AppText variant="heading" style={styles.boxTitle}>1. Make your two links</AppText>
          <AppText variant="caption" style={styles.small}>
            {hasUnknownLinks
              ? "You already made links on another device. Making new ones here turns the old ones off, so update your automations afterwards."
              : "They work like a password for your status: don't share them."}
          </AppText>
          <PrimaryButton
            title={hasUnknownLinks ? "Make new links" : "Make my links"}
            onPress={makeLinks}
            isWorking={isWorking}
          />
        </Card>
      ) : (
        <>
          <Card style={styles.box}>
            <AppText variant="heading" style={styles.boxTitle}>1. Your links</AppText>
            <AppText variant="caption" style={styles.small}>
              They work like a password for your status: don't share them. Copy each one when a
              step below asks for it.
            </AppText>
            <LinkRow label="Arriving" url={statusLinkUrl(SUPABASE_URL, token, "at_uni")} />
            <LinkRow label="Leaving" url={statusLinkUrl(SUPABASE_URL, token, "not_at_uni")} />
          </Card>

          <Steps status="at_uni" />
          <Steps status="not_at_uni" />

          <Card style={styles.box}>
            <AppText variant="heading" style={styles.boxTitle}>4. Check it</AppText>
            <AppText style={styles.step}>
              In the Automation tab you should see two automations, "When I arrive" and "When I
              leave". Next time you're on campus, your friends will see you as "At uni" without
              you opening anything.
            </AppText>
          </Card>

          <Card style={styles.box}>
            <AppText variant="heading" style={styles.boxTitle}>Turn it off</AppText>
            <AppText style={styles.step}>
              Delete the two automations in Shortcuts, or turn the links off here (the
              automations then change nothing). Ghost mode also stops them.
            </AppText>
            <Button
              title="Turn off my links"
              variant="danger"
              style={styles.danger}
              disabled={isWorking}
              onPress={() =>
                confirmAction({
                  title: "Turn off your links?",
                  message: "Your automations will stop changing your status.",
                  confirmLabel: "Turn off",
                  isDestructive: true,
                  onConfirm: turnOff,
                })
              }
            />
          </Card>
        </>
      )}
    </ScrollView>
  );
}

function Steps({ status }: { status: LinkStatus }) {
  const isArrive = status === "at_uni";
  return (
    <Card style={styles.box}>
      <AppText variant="heading" style={styles.boxTitle}>
        {isArrive ? "2. When you arrive" : "3. When you leave"}
      </AppText>
      <AppText style={styles.step}>
        1. Open the{" "}
        <AppText
          variant="bodyStrong"
          tone="primary"
          style={styles.link}
          onPress={openShortcutsApp}
          accessibilityRole="link"
          accessibilityHint="Opens the Shortcuts app, or the App Store if it isn't installed"
        >
          Shortcuts app
        </AppText>{" "}
        → Automation (bottom) → +.
      </AppText>
      <AppText style={styles.step}>
        2. Choose <AppText variant="bodyStrong">{isArrive ? "Arrive" : "Leave"}</AppText>. Tap Location →
        Choose, search <AppText variant="bodyStrong">{CAMPUS_SEARCH}</AppText> (the TUHH canteen), then drag
        the circle so it covers the campus. Done.
      </AppText>
      <AppText style={styles.step}>
        3. Choose <AppText variant="bodyStrong">Run Immediately</AppText>, then Next.
      </AppText>
      <AppText style={styles.step}>
        4. Tap <AppText variant="bodyStrong">New Blank Automation</AppText> → Add Action → search{" "}
        <AppText variant="bodyStrong">Get Contents of URL</AppText> and tap it.
      </AppText>
      <AppText style={styles.step}>
        5. Tap the blue "URL" and paste your{" "}
        <AppText variant="bodyStrong">{isArrive ? "Arriving" : "Leaving"}</AppText> link. Done.
      </AppText>
    </Card>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // No clipboard access (e.g. not https): the link is selectable, so it can be copied by hand.
    }
  }

  return (
    <View style={[styles.linkRow, { backgroundColor: colors.surfaceMuted }]}>
      <View style={styles.linkHeader}>
        <AppText variant="bodyStrong">{label}</AppText>
        {Platform.OS === "web" && (
          <Button title={copied ? "Copied ✓" : "Copy"} variant="plain" onPress={copy} style={styles.copy} />
        )}
      </View>
      <AppText variant="caption" style={styles.url} selectable numberOfLines={2}>
        {url}
      </AppText>
    </View>
  );
}

function PrimaryButton(props: { title: string; onPress: () => void; isWorking: boolean }) {
  return <Button title={props.title} onPress={props.onPress} loading={props.isWorking} />;
}

const styles = StyleSheet.create({
  content: { padding: 20, paddingBottom: 40, maxWidth: 640, width: "100%", alignSelf: "center" },
  title: { marginBottom: 8 },
  paragraph: { marginBottom: 16, lineHeight: 23 },
  problem: { marginBottom: 12 },
  spinner: { marginVertical: 16 },
  box: { marginBottom: 12 },
  boxTitle: { marginBottom: 8 },
  small: { marginBottom: 12 },
  step: { marginBottom: 8, lineHeight: 22 },
  link: { textDecorationLine: "underline" },
  linkRow: { marginTop: 8, padding: 12, borderRadius: 12 },
  linkHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  copy: { minHeight: 36, paddingHorizontal: 8 },
  url: { fontFamily: Platform.OS === "web" ? "monospace" : undefined },
  danger: { marginTop: 4, alignSelf: "flex-start", paddingHorizontal: 0 },
});
