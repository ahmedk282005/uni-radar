import { ScrollView, StyleSheet } from "react-native";

import { SectionTitle } from "@/components/ui/Card";
import { useSession } from "@/features/auth/SessionProvider";
import { CertificateSection } from "@/features/wallet/CertificateSection";
import { LibraryCardSection } from "@/features/wallet/LibraryCardSection";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

// Said in both ⓘ sheets: it used to be a line under the wallet (#117).
const STAYS_HERE = IS_WEB
  ? "Your wallet stays in this browser on this phone. It's never uploaded, and your friends can't see it."
  : "Your wallet stays on this phone. It's never uploaded, and your friends can't see it.";

const LIBRARY_CARD_INFO = {
  title: "Library card",
  text: [
    IS_WEB
      ? "Type in the number under the barcode on your TUB library card once. Then show it at the desk or self-checkout instead of the plastic card."
      : "Scan the barcode on your TUB library card once. Then show it at the desk or self-checkout instead of the plastic card.",
    STAYS_HERE,
  ],
};

const CERTIFICATE_INFO = {
  title: "Enrollment certificate",
  text: [
    "Your Immatrikulationsbescheinigung as a PDF, from the TUHH portal. Ready whenever someone asks you to prove you're a student.",
    STAYS_HERE,
  ],
};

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
      <SectionTitle title="Library card" info={LIBRARY_CARD_INFO} />
      {/* key: another account signed in on this phone starts from its own (empty) wallet. */}
      <LibraryCardSection key={userId} userId={userId} />
      <SectionTitle title="Enrollment certificate" info={CERTIFICATE_INFO} />
      <CertificateSection key={`certificate-${userId}`} userId={userId} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 40 },
});
