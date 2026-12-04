import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";

import { useOnboarding } from "@/features/onboarding/OnboardingProvider";
import { INTRO_PAGES } from "@/features/onboarding/intro-pages";

// First start only: what Uni Radar is, what it shares, and what automatic detection needs.
export default function Welcome() {
  const { finishIntro } = useOnboarding();
  const [pageIndex, setPageIndex] = useState(0);

  const page = INTRO_PAGES[pageIndex];
  const isLast = pageIndex === INTRO_PAGES.length - 1;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.top}>
        {!isLast && (
          <Pressable onPress={() => setPageIndex(INTRO_PAGES.length - 1)} hitSlop={8}>
            <Text style={styles.skip}>Skip</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.page}>
        <Icon name={page.icon} emoji={page.emoji} color="#1a73e8" size={72} />
        <Text style={styles.title}>{page.title}</Text>
        <Text style={styles.text}>{page.text}</Text>
      </View>

      <View style={styles.dots} accessibilityLabel={`Page ${pageIndex + 1} of ${INTRO_PAGES.length}`}>
        {INTRO_PAGES.map((p, index) => (
          <View key={p.title} style={[styles.dot, index === pageIndex && styles.dotActive]} />
        ))}
      </View>

      <View style={styles.buttons}>
        {isLast ? (
          <>
            <PrimaryButton title="Create account" onPress={() => finishIntro("sign-up")} />
            <Pressable onPress={() => finishIntro("sign-in")} style={styles.secondary} hitSlop={8}>
              <Text style={styles.secondaryText}>I already have an account</Text>
            </Pressable>
          </>
        ) : (
          <PrimaryButton title="Next" onPress={() => setPageIndex(pageIndex + 1)} />
        )}
      </View>
    </SafeAreaView>
  );
}

function PrimaryButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed]}
      accessibilityRole="button"
    >
      <Text style={styles.primaryText}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#ffffff" },
  top: { height: 48, alignItems: "flex-end", justifyContent: "center", paddingHorizontal: 24 },
  skip: { fontSize: 16, color: "#666666" },
  page: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32 },
  title: { marginTop: 28, fontSize: 24, fontWeight: "700", textAlign: "center" },
  text: { marginTop: 16, fontSize: 17, lineHeight: 25, color: "#444444", textAlign: "center" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginBottom: 24 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#d0d4da" },
  dotActive: { backgroundColor: "#1a73e8" },
  buttons: { paddingHorizontal: 24, paddingBottom: 24, minHeight: 120 },
  primary: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#1a73e8",
  },
  primaryPressed: { opacity: 0.8 },
  primaryText: { fontSize: 17, fontWeight: "600", color: "#ffffff" },
  secondary: { alignItems: "center", paddingVertical: 14 },
  secondaryText: { fontSize: 16, color: "#1a73e8" },
});
