import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { confirmAction } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import { pickCertificate, prepareCertificate, removeCertificate, showCertificate } from "./certificate-file";
import { certificateFileLabel, loadCertificateMeta, type CertificateMeta } from "./certificate-meta";

// The enrollment certificate on the Wallet tab: pick the PDF once, then open it full screen
// whenever someone wants proof of being a student (#106).
export function CertificateSection({ userId }: { userId: string }) {
  const { colors } = useTheme();
  const [meta, setMeta] = useState<CertificateMeta | null>(() => loadCertificateMeta(userId));
  const [isPicking, setIsPicking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The web version opens the PDF in a new tab, which browsers only allow right inside the tap,
  // so the file is read from the browser's storage before that.
  useEffect(() => {
    if (meta !== null) {
      prepareCertificate().catch(() => {});
    }
  }, [meta]);

  async function pick() {
    setError(null);
    setIsPicking(true);
    const outcome = await pickCertificate(userId);
    setIsPicking(false);
    if (outcome.status === "saved") {
      haptic("success");
      setMeta(outcome.meta);
    } else if (outcome.status === "error") {
      setError(outcome.message);
    }
  }

  async function show() {
    setError(null);
    const outcome = await showCertificate();
    if (!outcome.ok) {
      setError(outcome.message);
    }
  }

  function confirmRemove() {
    confirmAction({
      title: "Remove the certificate?",
      message: "It's only saved on this phone. You can add it again any time.",
      confirmLabel: "Remove",
      isDestructive: true,
      onConfirm: () => {
        removeCertificate().catch(() => {});
        setMeta(null);
        setError(null);
      },
    });
  }

  const errorText = error !== null && (
    <AppText variant="caption" tone="danger" style={styles.error}>
      {error}
    </AppText>
  );

  if (meta === null) {
    return (
      <Card>
        <View style={styles.header}>
          <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
            <Icon name={{ ios: "doc.text", android: "description" }} size={26} color={colors.primary} />
          </View>
          <View style={styles.flex}>
            <AppText variant="heading">Add your enrollment certificate</AppText>
            <AppText variant="caption" style={styles.gapTop}>
              The Immatrikulationsbescheinigung as a PDF, from the TUHH portal. Ready whenever someone asks
              you to prove you're a student.
            </AppText>
          </View>
        </View>
        <Button title="Choose PDF" onPress={pick} loading={isPicking} style={styles.firstButton} />
        {errorText}
      </Card>
    );
  }

  return (
    <Card>
      <View style={styles.header}>
        <View style={[styles.icon, { backgroundColor: colors.accentSoft }]}>
          <Icon name={{ ios: "doc.text", android: "description" }} size={26} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          {/* A fixed title: German file names are long single words that would break mid-word in
              big type. */}
          <AppText variant="heading">Enrollment certificate</AppText>
          <AppText variant="caption" numberOfLines={2} style={styles.gapTop}>
            {certificateFileLabel(meta.fileName)}
          </AppText>
          <AppText variant="caption">Added {formatDay(meta.addedAt)}</AppText>
        </View>
      </View>
      <Button title="Show certificate" onPress={show} style={styles.firstButton} />
      {errorText}
      <View style={styles.footer}>
        <Button title="Replace" variant="plain" onPress={pick} loading={isPicking} />
        <Button title="Remove" variant="danger" onPress={confirmRemove} />
      </View>
      {IS_WEB && (
        <AppText variant="caption" style={styles.gapTop}>
          Opens in a new tab.
        </AppText>
      )}
    </Card>
  );
}

// "8 Dec 2026": when it was added, so an old semester's certificate stands out.
function formatDay(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gapTop: { marginTop: 4 },
  header: { flexDirection: "row", gap: 14 },
  icon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  firstButton: { marginTop: 16 },
  error: { marginTop: 10 },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 6 },
});
