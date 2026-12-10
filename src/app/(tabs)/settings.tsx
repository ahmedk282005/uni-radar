import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { Card, Divider, SectionTitle } from "@/components/ui/Card";
import { KeyboardScrollView } from "@/components/ui/KeyboardScrollView";
import { AppLockRow } from "@/features/app-lock/AppLockRow";
import { DeleteAccountButton } from "@/features/account/DeleteAccountButton";
import { DownloadDataRow } from "@/features/account/DownloadDataRow";
import { DisplayNameRow } from "@/features/account/DisplayNameRow";
import { SignOutButton } from "@/features/account/SignOutButton";
import { useSession } from "@/features/auth/SessionProvider";
import { BuildingSharingRow } from "@/features/building/BuildingSharingRow";
import { CampusCountRow } from "@/features/campus/CampusCountRow";
import { AvatarRow } from "@/features/everyone/AvatarRow";
import { FeedbackRow } from "@/features/feedback/FeedbackRow";
import { AutoDetectBar } from "@/features/geofence/AutoDetectBar";
import { ArrivalSharingRow } from "@/features/notifications/ArrivalSharingRow";
import { NotificationsRow } from "@/features/notifications/NotificationsRow";
import { HowItWorksRow } from "@/features/onboarding/HowItWorksRow";
import { HappyHourRow, MensaReminderRow } from "@/features/reminders/ReminderRows";
import { AppearanceRow } from "@/features/settings/AppearanceRow";
import { LanguageRow } from "@/features/settings/LanguageRow";
import { GhostModeRow } from "@/features/settings/GhostModeRow";
import { BlockedPeopleRow } from "@/features/safety/BlockedPeopleRow";
import { PrivacyPolicyRow } from "@/features/settings/PrivacyPolicyRow";
import { StatusLinkRow } from "@/features/status-link/StatusLinkRow";
import { VersionRow } from "@/features/updates/VersionRow";
import { WhatsNewRow } from "@/features/whats-new/WhatsNewRow";
import { IS_WEB } from "@/lib/platform";
import { settingsStrings } from "@/features/settings/strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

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
      // Without this, a tap on "Save" while the keyboard is open only closes the keyboard.
      keyboardShouldPersistTaps="handled"
    >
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
            <MensaReminderRow />
            <Divider />
            <HappyHourRow />
          </>
        )}
      </Section>
      <Section title={s.sectionLocation}>
        {/* The web version (iPhones for now) has no geofencing; Shortcuts links instead. */}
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
      <Section title={s.sectionProfile}>
        <DisplayNameRow userId={userId} />
      </Section>
      <Section title={s.sectionLook}>
        <AppearanceRow />
        <Divider />
        <LanguageRow />
      </Section>
      <Section title={s.sectionFeedback}>
        <FeedbackRow />
      </Section>
      <Section title={s.sectionAccount}>
        <SignOutButton />
        <Divider />
        <DownloadDataRow />
        <Divider />
        <DeleteAccountButton />
      </Section>
      <Section title={s.sectionAbout}>
        <WhatsNewRow />
        <Divider />
        <HowItWorksRow />
        <Divider />
        <PrivacyPolicyRow />
        <Divider />
        <VersionRow />
      </Section>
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
  content: { paddingHorizontal: 20, paddingBottom: 40 },
});
