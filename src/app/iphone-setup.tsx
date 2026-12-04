import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useSession } from "@/features/auth/SessionProvider";
import {
  createStatusLinkToken,
  deleteStatusLinkToken,
  fetchStatusLinkCreatedAt,
  storedStatusLinkToken,
} from "@/features/status-link/status-link-api";
import { statusLinkUrl, type LinkStatus } from "@/features/status-link/status-link-url";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
// What friends type into the automation's location search.
const CAMPUS_ADDRESS = "Am Schwarzenberg-Campus 1, Hamburg";

// Automatic status on an iPhone without the app: two Apple Shortcuts automations open personal
// links (see supabase/functions/status-link). Web only for now; the iOS app replaces this later.
export default function IphoneSetup() {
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
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Automatic status on iPhone</Text>
      <Text style={styles.paragraph}>
        The Shortcuts app on your iPhone can set you to "At uni" when you arrive at TUHH and "Not at
        uni" when you leave. Your iPhone checks where it is by itself; Uni Radar only gets "at uni"
        or "not at uni".
      </Text>

      {problem !== null && <Text style={styles.problem}>{problem}</Text>}

      {linkExists === null && problem === null ? (
        <ActivityIndicator style={styles.spinner} />
      ) : token === null ? (
        <View style={styles.box}>
          <Text style={styles.boxTitle}>1. Make your two links</Text>
          <Text style={styles.small}>
            {hasUnknownLinks
              ? "You already made links on another device. Making new ones here turns the old ones off, so update your automations afterwards."
              : "They work like a password for your status: don't share them."}
          </Text>
          <PrimaryButton
            title={hasUnknownLinks ? "Make new links" : "Make my links"}
            onPress={makeLinks}
            isWorking={isWorking}
          />
        </View>
      ) : (
        <>
          <View style={styles.box}>
            <Text style={styles.boxTitle}>1. Your links</Text>
            <Text style={styles.small}>
              They work like a password for your status: don't share them. Copy each one when a
              step below asks for it.
            </Text>
            <LinkRow label="Arriving" url={statusLinkUrl(SUPABASE_URL, token, "at_uni")} />
            <LinkRow label="Leaving" url={statusLinkUrl(SUPABASE_URL, token, "not_at_uni")} />
          </View>

          <Steps status="at_uni" />
          <Steps status="not_at_uni" />

          <View style={styles.box}>
            <Text style={styles.boxTitle}>4. Check it</Text>
            <Text style={styles.step}>
              In the Automation tab you should see two automations, "When I arrive" and "When I
              leave". Next time you're on campus, your friends will see you as "At uni" without
              you opening anything.
            </Text>
          </View>

          <View style={styles.box}>
            <Text style={styles.boxTitle}>Turn it off</Text>
            <Text style={styles.step}>
              Delete the two automations in Shortcuts, or turn the links off here (the
              automations then change nothing). Ghost mode also stops them.
            </Text>
            <Pressable onPress={() => confirmTurnOff(turnOff)} disabled={isWorking} hitSlop={8}>
              <Text style={styles.danger}>Turn off my links</Text>
            </Pressable>
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Steps({ status }: { status: LinkStatus }) {
  const isArrive = status === "at_uni";
  return (
    <View style={styles.box}>
      <Text style={styles.boxTitle}>
        {isArrive ? "2. When you arrive" : "3. When you leave"}
      </Text>
      <Text style={styles.step}>1. Open the Shortcuts app → Automation (bottom) → +.</Text>
      <Text style={styles.step}>
        2. Choose <Text style={styles.bold}>{isArrive ? "Arrive" : "Leave"}</Text>. Tap Location →
        Choose, search <Text style={styles.bold}>{CAMPUS_ADDRESS}</Text>, then drag the circle so it
        covers the campus. Done.
      </Text>
      <Text style={styles.step}>
        3. Choose <Text style={styles.bold}>Run Immediately</Text>, then Next.
      </Text>
      <Text style={styles.step}>
        4. Tap <Text style={styles.bold}>New Blank Automation</Text> → Add Action → search{" "}
        <Text style={styles.bold}>Get Contents of URL</Text> and tap it.
      </Text>
      <Text style={styles.step}>
        5. Tap the blue "URL" and paste your{" "}
        <Text style={styles.bold}>{isArrive ? "Arriving" : "Leaving"}</Text> link. Done.
      </Text>
    </View>
  );
}

function LinkRow({ label, url }: { label: string; url: string }) {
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
    <View style={styles.linkRow}>
      <View style={styles.linkHeader}>
        <Text style={styles.linkLabel}>{label}</Text>
        {Platform.OS === "web" && (
          <Pressable onPress={copy} hitSlop={8}>
            <Text style={styles.action}>{copied ? "Copied ✓" : "Copy"}</Text>
          </Pressable>
        )}
      </View>
      <Text style={styles.url} selectable numberOfLines={2}>
        {url}
      </Text>
    </View>
  );
}

function PrimaryButton(props: { title: string; onPress: () => void; isWorking: boolean }) {
  if (props.isWorking) {
    return <ActivityIndicator style={styles.spinner} />;
  }
  return (
    <Pressable
      onPress={props.onPress}
      style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
      accessibilityRole="button"
    >
      <Text style={styles.primaryText}>{props.title}</Text>
    </Pressable>
  );
}

// window.confirm on the web (Alert has no buttons there), Alert elsewhere.
function confirmTurnOff(onConfirm: () => void) {
  const question = "Turn off your links? Your automations will stop changing your status.";
  if (Platform.OS === "web") {
    if (window.confirm(question)) {
      onConfirm();
    }
    return;
  }
  Alert.alert("Turn off links", question, [
    { text: "Cancel", style: "cancel" },
    { text: "Turn off", style: "destructive", onPress: onConfirm },
  ]);
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#f2f2f4" },
  content: { padding: 16, paddingBottom: 40, maxWidth: 640, width: "100%", alignSelf: "center" },
  title: { marginBottom: 8, fontSize: 22, fontWeight: "600" },
  paragraph: { marginBottom: 16, fontSize: 16, lineHeight: 23, color: "#333333" },
  problem: { marginBottom: 12, color: "#b3261e" },
  spinner: { marginVertical: 16 },
  box: { marginBottom: 12, padding: 16, borderRadius: 12, backgroundColor: "#ffffff" },
  boxTitle: { marginBottom: 8, fontSize: 17, fontWeight: "600" },
  small: { marginBottom: 12, fontSize: 14, lineHeight: 20, color: "#666666" },
  step: { marginBottom: 8, fontSize: 15, lineHeight: 22 },
  bold: { fontWeight: "600" },
  linkRow: { marginTop: 8, padding: 12, borderRadius: 8, backgroundColor: "#f4f6f9" },
  linkHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  linkLabel: { fontSize: 15, fontWeight: "600" },
  url: { fontSize: 12, color: "#555555", fontFamily: Platform.OS === "web" ? "monospace" : undefined },
  action: { fontSize: 15, fontWeight: "600", color: "#1a73e8" },
  danger: { marginTop: 4, fontSize: 15, fontWeight: "600", color: "#b3261e" },
  primary: { alignItems: "center", paddingVertical: 14, borderRadius: 12, backgroundColor: "#1a73e8" },
  pressed: { opacity: 0.8 },
  primaryText: { fontSize: 17, fontWeight: "600", color: "#ffffff" },
});
