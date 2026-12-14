import { ScrollView, StyleSheet } from "react-native";

import { SectionTitle } from "@/components/ui/Card";
import { useSession } from "@/features/auth/SessionProvider";
import { TIMETABLE_ENABLED } from "@/features/timetable/timetable-enabled";
import { TimetableSection } from "@/features/timetable/TimetableSection";
import { TuneMessagesSection } from "@/features/tune-messages/TuneMessagesSection";
import { UniLinks } from "@/features/uni-links/UniLinks";
import { CertificateSection } from "@/features/wallet/CertificateSection";
import { LibraryCardSection } from "@/features/wallet/LibraryCardSection";
import { walletStrings } from "@/features/wallet/strings";
import { useStrings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

// Student documents to show on campus, kept on this phone only (owner's choice): the TUB
// library card (#104) and the enrollment certificate (#106). Stud.IP, TUNE (#228) and SOGo (#292)
// sit on top (owner's pick: here rather than in Settings or the Campus tab, and the tab keeps its
// name), and above them your timetable (#227) once it's back (parked by the owner, see timetable-enabled.ts).
// Your TUNE messages (#333) sit right under the TUNE button, read from your private TUNE feed.
export default function Wallet() {
  const { colors } = useTheme();
  const s = useStrings(walletStrings);
  // Said in both ⓘ sheets: it used to be a line under the wallet (#117).
  const staysHere = IS_WEB ? s.staysHereWeb : s.staysHere;
  const libraryCardInfo = { title: s.libraryCard, text: [s.libraryCardInfo, staysHere] };
  const certificateInfo = { title: s.certificate, text: [s.certificateInfo, staysHere] };
  const { session } = useSession();
  // Only signed-in people reach this screen (root layout); this is just for TypeScript.
  const userId = session?.user.id ?? null;
  if (userId === null) {
    return null;
  }

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      {/* key: another account signed in on this phone starts from its own (empty) timetable. */}
      {TIMETABLE_ENABLED && <TimetableSection key={`timetable-${userId}`} userId={userId} />}
      <UniLinks />
      {/* key: another account signed in on this phone starts without this one's TUNE feed. */}
      <TuneMessagesSection key={`tune-${userId}`} userId={userId} />
      <SectionTitle title={s.libraryCard} info={libraryCardInfo} />
      {/* key: another account signed in on this phone starts from its own (empty) wallet. */}
      <LibraryCardSection key={userId} userId={userId} />
      <SectionTitle title={s.certificate} info={certificateInfo} />
      <CertificateSection key={`certificate-${userId}`} userId={userId} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 40 },
});
