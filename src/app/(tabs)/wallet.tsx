import { ScrollView, StyleSheet } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { SectionTitle } from "@/components/ui/Card";
import { useSession } from "@/features/auth/SessionProvider";
import { CertificateSection } from "@/features/wallet/CertificateSection";
import { LibraryCardSection } from "@/features/wallet/LibraryCardSection";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

// Student documents to show on campus, kept on this phone only (owner's choice): the TUB
// library card (#104) and the enrollment certificate (#106).
export default function Wallet() {
  const { colors } = useTheme();
  const { session } = useSession();
  // Only signed-in people reach this screen (root layout); this is just for TypeScript.
  const userId = session?.user.id ?? null;
  if (userId === null) {
    return null;
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <SectionTitle title="Library card" />
      {/* key: another account signed in on this phone starts from its own (empty) wallet. */}
      <LibraryCardSection key={userId} userId={userId} />
      <SectionTitle title="Enrollment certificate" />
      <CertificateSection key={`certificate-${userId}`} userId={userId} />
      <AppText variant="caption" style={styles.privacy}>
        {IS_WEB
          ? "Your wallet stays in this browser on this phone. It's never uploaded, and your friends can't see it."
          : "Your wallet stays on this phone. It's never uploaded, and your friends can't see it."}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 40 },
  privacy: { marginTop: 16, marginHorizontal: 4 },
});
