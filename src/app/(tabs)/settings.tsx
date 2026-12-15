import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Card, Divider, SectionTitle } from "@/components/ui/Card";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { AppLockRow } from "@/features/app-lock/AppLockRow";
import { DeleteAccountButton } from "@/features/account/DeleteAccountButton";
import { DownloadDataRow } from "@/features/account/DownloadDataRow";
import { DisplayNameRow } from "@/features/account/DisplayNameRow";
import { SignOutRow } from "@/features/account/SignOutButton";
import { useSession } from "@/features/auth/SessionProvider";
import { BuildingSharingRow } from "@/features/building/BuildingSharingRow";
import { CampusCountRow } from "@/features/campus/CampusCountRow";
import { AvatarRow } from "@/features/everyone/AvatarRow";
import { FeedbackRow } from "@/features/feedback/FeedbackRow";
import { AutoDetectBar } from "@/features/geofence/AutoDetectBar";
import { ArrivalSharingRow } from "@/features/notifications/ArrivalSharingRow";
import { NotificationsRow } from "@/features/notifications/NotificationsRow";
import { HowItWorksRow } from "@/features/onboarding/HowItWorksRow";
import { HappyHourRow } from "@/features/reminders/ReminderRows";
import { AppearanceRow } from "@/features/settings/AppearanceRow";
import { LanguageRow } from "@/features/settings/LanguageRow";
import { GhostModeRow } from "@/features/settings/GhostModeRow";
import { BlockedPeopleRow } from "@/features/safety/BlockedPeopleRow";
import { PrivacyPolicyRow } from "@/features/settings/PrivacyPolicyRow";
import { TermsRow } from "@/features/settings/TermsRow";
import { StatusLinkRow } from "@/features/status-link/StatusLinkRow";
import { VersionFooter } from "@/features/updates/VersionFooter";
import { WhatsNewRow } from "@/features/whats-new/WhatsNewRow";
import { IS_WEB } from "@/lib/platform";
import { settingsStrings } from "@/features/settings/strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// One list in the style of the phone's own settings (#297): who you are, what the app knows
// about where you are, who sees you, what it tells you, how it looks, help, and your account
// last. Tappable rows all look the same (SettingsRow); ⓘ only where a switch decides who learns
// something about you. The version sits small at the very bottom.
export default function Settings() {
  const { colors } = useTheme();
  const { session } = useSession();
  const s = useStrings(settingsStrings);
  // Only signed-in people reach this screen (root layout); this is just for TypeScript.
  const userId = session?.user.id ?? null;
  if (userId === null) {
    return null;
  }

  return (
    <KeyboardScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Section title={s.sectionProfile}>
        <DisplayNameRow userId={userId} />
      </Section>
      <Section title={s.sectionLocation}>
        {/* The web version has no geofencing; Shortcuts links instead. */}
        {IS_WEB ? (
          <StatusLinkRow />
        ) : (
          <>
            <AutoDetectBar />
            <Divider />
            <BuildingSharingRow userId={userId} />
          </>
        )}
      </Section>
      <Section title={s.sectionPrivacy}>
        <GhostModeRow userId={userId} />
        <Divider />
        <CampusCountRow userId={userId} />
        <Divider />
        <AvatarRow />
        <Divider />
        <BlockedPeopleRow />
        {/* Renders nothing on phones without Face ID / fingerprint, so its divider lives inside. */}
        <AppLockRow />
      </Section>
      <Section title={s.sectionNotifications}>
        <NotificationsRow userId={userId} />
        <Divider />
        <ArrivalSharingRow userId={userId} />
        {!IS_WEB && (
          <>
            <Divider />
            <HappyHourRow />
          </>
        )}
      </Section>
      <Section title={s.sectionAppearance}>
        <AppearanceRow />
        <Divider />
        <LanguageRow />
      </Section>
      <Section title={s.sectionHelp}>
        <HowItWorksRow />
        <Divider />
        <WhatsNewRow />
        <Divider />
        <FeedbackRow />
        <Divider />
        <PrivacyPolicyRow />
        <Divider />
        <TermsRow />
      </Section>
      <Section title={s.sectionAccount}>
        <DownloadDataRow />
        <Divider />
        <SignOutRow />
        <Divider />
        <DeleteAccountButton />
      </Section>
      <VersionFooter />
    </KeyboardScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <SectionTitle title={title} />
      <Card padded={false}>{children}</Card>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 32 },
});
