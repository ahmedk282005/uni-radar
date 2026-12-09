import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { introPages } from "@/features/onboarding/intro-pages";
import { useOnboarding } from "@/features/onboarding/OnboardingProvider";
import { onboardingStrings } from "@/features/onboarding/strings";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// First start only: what Campus Radar is, what it shares, and what automatic detection needs.
export default function Welcome() {
  const { colors } = useTheme();
  const { finishIntro } = useOnboarding();
  const s = useStrings(onboardingStrings);
  const common = useStrings(commonStrings);
  const [pageIndex, setPageIndex] = useState(0);
  // Built on every draw (three small objects), so a language change shows at once.
  const pages = introPages();

  const page = pages[pageIndex];
  const isLast = pageIndex === pages.length - 1;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        {!isLast && (
          <Button title={common.skip} variant="plain" onPress={() => setPageIndex(pages.length - 1)} />
        )}
      </View>

      <View style={styles.page}>
        <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
          <Icon name={page.icon} color={colors.primary} size={64} />
        </View>
        <AppText variant="hero" style={styles.center} accessibilityRole="header">
          {page.title}
        </AppText>
        <AppText variant="body" tone="muted" style={[styles.center, styles.text]}>
          {page.text}
        </AppText>
      </View>

      <View style={styles.dots} accessibilityLabel={common.pageOf(pageIndex + 1, pages.length)}>
        {pages.map((p, index) => (
          <View
            key={p.title}
            style={[
              styles.dot,
              { backgroundColor: index === pageIndex ? colors.primary : colors.border },
              index === pageIndex && styles.dotActive,
            ]}
          />
        ))}
      </View>

      <View style={styles.buttons}>
        {isLast ? (
          <>
            <Button title={s.createAccount} onPress={() => finishIntro("sign-up")} />
            <Button title={s.haveAccount} variant="plain" onPress={() => finishIntro("sign-in")} />
          </>
        ) : (
          <Button title={common.next} onPress={() => setPageIndex(pageIndex + 1)} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { height: 52, alignItems: "flex-end", justifyContent: "center", paddingHorizontal: 12 },
  page: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 32, gap: 20 },
  badge: { width: 128, height: 128, borderRadius: 64, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  center: { textAlign: "center" },
  text: { lineHeight: 24 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginBottom: 24 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
  buttons: { paddingHorizontal: 24, paddingBottom: 24, minHeight: 120, gap: 8 },
});
