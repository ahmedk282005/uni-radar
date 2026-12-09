import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { useSession } from "@/features/auth/SessionProvider";
import { setCountedOnCampus } from "@/features/campus/campus-api";
import { EmojiAvatar } from "@/features/everyone/EmojiAvatar";
import { fetchMyAvatar } from "@/features/everyone/everyone-api";
import { rememberEveryoneQuestionAnswered } from "@/features/everyone/everyone-question-storage";
import { everyoneStrings } from "@/features/everyone/strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// "Show you in Everyone?" (#159): asked once, over the radar (use-everyone-question-on-start.ts).
// The app recommends staying in (owner's pick, Dec 9), but either answer is one tap and can be
// changed in Settings → Privacy. Nothing is remembered until the answer is saved on the server.
export default function EveryoneQuestion() {
  const { colors } = useTheme();
  const s = useStrings(everyoneStrings);
  const router = useRouter();
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  // Only decoration: if it can't be loaded, the question works without it.
  const [avatar, setAvatar] = useState<string | null>(null);
  const [saving, setSaving] = useState<"yes" | "no" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;
    fetchMyAvatar()
      .then((mine) => {
        if (!isCancelled) {
          setAvatar(mine);
        }
      })
      .catch(() => undefined);
    return () => {
      isCancelled = true;
    };
  }, []);

  function close() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  async function answer(showMe: boolean) {
    if (userId === null) {
      return;
    }
    setSaving(showMe ? "yes" : "no");
    setError(null);
    try {
      await setCountedOnCampus(userId, showMe);
      rememberEveryoneQuestionAnswered(userId);
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : s.saveError);
      setSaving(null);
    }
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="label" tone="primary">
          {s.questionLabel}
        </AppText>
        <View style={styles.avatar}>
          {avatar !== null && <EmojiAvatar avatar={avatar} size={88} />}
        </View>
        <AppText variant="title" accessibilityRole="header">
          {s.questionTitle}
        </AppText>
        <AppText>{s.questionBody1}</AppText>
        {avatar !== null && <AppText>{s.questionYourAvatar(avatar)}</AppText>}
        <AppText>{s.questionBody2}</AppText>
        <AppText tone="muted">{s.questionRecommend}</AppText>
      </ScrollView>
      <View style={styles.buttons}>
        {error !== null && (
          <AppText variant="caption" tone="danger" style={styles.error}>
            {error}
          </AppText>
        )}
        <Button
          title={s.questionYes}
          onPress={() => void answer(true)}
          loading={saving === "yes"}
          disabled={saving !== null}
        />
        <Button
          title={s.questionNo}
          variant="secondary"
          onPress={() => void answer(false)}
          loading={saving === "no"}
          disabled={saving !== null}
        />
        <AppText variant="caption" style={styles.footnote}>
          {s.questionChangeLater}
        </AppText>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: 28, paddingTop: 20, paddingBottom: 12, gap: 14 },
  avatar: { minHeight: 88, alignItems: "center", marginVertical: 12 },
  buttons: { paddingHorizontal: 24, paddingBottom: 24, gap: 10 },
  error: { textAlign: "center" },
  footnote: { textAlign: "center", marginTop: 4 },
});
