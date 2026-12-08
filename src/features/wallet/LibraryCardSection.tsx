import { useState } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Barcode } from "@/components/ui/Barcode";
import { FORMAT_LABELS, type BarcodeFormat } from "@/components/ui/barcode-pattern";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";
import { confirmAction } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import { cardFromTyped } from "./library-card";
import { loadLibraryCard, removeLibraryCard, saveLibraryCard, type LibraryCard } from "./library-card-storage";
import { ScanCardModal } from "./ScanCardModal";
import { ShowCardModal } from "./ShowCardModal";

// The TUB library card on the Wallet tab: add it once (scan or type), then tap it at the desk.
export function LibraryCardSection({ userId }: { userId: string }) {
  const [card, setCard] = useState<LibraryCard | null>(() => loadLibraryCard(userId));
  const [isScanning, setIsScanning] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isShowing, setIsShowing] = useState(false);

  function save(number: string, format: BarcodeFormat, isTyped: boolean) {
    const saved: LibraryCard = { userId, number, format, isTyped, addedAt: new Date().toISOString() };
    saveLibraryCard(saved);
    setCard(saved);
  }

  function confirmRemove() {
    confirmAction({
      title: "Remove your library card?",
      message: "It's only saved on this phone. You can add it again any time.",
      confirmLabel: "Remove",
      isDestructive: true,
      onConfirm: () => {
        removeLibraryCard();
        setCard(null);
      },
    });
  }

  return (
    <>
      {card === null ? (
        <EmptyCard onScan={() => setIsScanning(true)} onType={() => setIsTyping(true)} />
      ) : (
        <SavedCard card={card} onShow={() => setIsShowing(true)} onRemove={confirmRemove} />
      )}
      {isScanning && (
        <ScanCardModal
          onClose={() => setIsScanning(false)}
          onCard={({ number, format }) => {
            setIsScanning(false);
            save(number, format, false);
          }}
        />
      )}
      <TypeNumberSheet
        isOpen={isTyping}
        onClose={() => setIsTyping(false)}
        onNumber={(number, format) => {
          setIsTyping(false);
          save(number, format, true);
        }}
      />
      {isShowing && card !== null && <ShowCardModal card={card} onClose={() => setIsShowing(false)} />}
    </>
  );
}

function EmptyCard({ onScan, onType }: { onScan: () => void; onType: () => void }) {
  const { colors } = useTheme();
  return (
    <Card>
      <View style={styles.emptyHeader}>
        <View style={[styles.emptyIcon, { backgroundColor: colors.accentSoft }]}>
          <Icon name={{ ios: "barcode", android: "barcode" }} size={26} color={colors.primary} />
        </View>
        <View style={styles.flex}>
          <AppText variant="heading">Add your library card</AppText>
          <AppText variant="caption" style={styles.gapTop}>
            {IS_WEB
              ? "Type in the number under the barcode. Then show it at the TUB desk or self-checkout instead of the plastic card."
              : "Scan the barcode on your TUB library card once. Then show it at the desk or self-checkout instead of the plastic card."}
          </AppText>
        </View>
      </View>
      <View style={styles.actions}>
        {/* The web version has no scanner: reading barcodes there needs extra code from
            another server (see the wallet notes in docs/DECISIONS.md). */}
        {!IS_WEB && <Button title="Scan card" onPress={onScan} style={styles.actionButton} />}
        <Button
          title="Type the number"
          variant={IS_WEB ? "primary" : "plain"}
          onPress={onType}
          style={styles.actionButton}
        />
      </View>
    </Card>
  );
}

function SavedCard({ card, onShow, onRemove }: { card: LibraryCard; onShow: () => void; onRemove: () => void }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  // The card's inner width: screen (or the web's 520 pt column) minus page and card padding.
  const barcodeWidth = Math.min(width, 520) - 40 - 32 - 24;
  return (
    <Card>
      <Pressable
        onPress={() => {
          haptic("tap");
          onShow();
        }}
        accessibilityRole="button"
        accessibilityLabel={`Library card ${card.number}. Show it big for the scanner`}
        style={({ pressed }) => [
          styles.cardFace,
          { backgroundColor: colors.qrLight, borderColor: colors.border },
          pressed && styles.pressed,
        ]}
      >
        <Barcode
          format={card.format}
          value={card.number}
          maxWidth={barcodeWidth}
          height={84}
          accessibilityLabel={`Barcode for ${card.number}`}
        />
        <AppText variant="bodyStrong" style={[styles.number, { color: colors.qrDark }]}>
          {card.number}
        </AppText>
      </Pressable>
      <Button title="Show at the desk" onPress={onShow} style={styles.showButton} />
      <View style={styles.footer}>
        <AppText variant="caption" style={styles.flex}>
          {FORMAT_LABELS[card.format]} · {card.isTyped ? "typed in" : "scanned from your card"}
        </AppText>
        <Button title="Remove" variant="danger" onPress={onRemove} />
      </View>
    </Card>
  );
}

function TypeNumberSheet({
  isOpen,
  onClose,
  onNumber,
}: {
  isOpen: boolean;
  onClose: () => void;
  onNumber: (number: string, format: BarcodeFormat) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    const result = cardFromTyped(text);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setText("");
    setError(null);
    onNumber(result.number, result.format);
  }

  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      title="Type your card number"
      subtitle="The number printed under the barcode on your library card, letters included."
    >
      <View style={styles.form}>
        <TextField
          label="Card number"
          value={text}
          onChangeText={(value) => {
            setText(value);
            setError(null);
          }}
          autoCapitalize="characters"
          autoCorrect={false}
          autoComplete="off"
          returnKeyType="done"
          onSubmitEditing={submit}
        />
        {error !== null && (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        )}
        <Button title="Save card" onPress={submit} />
        <AppText variant="caption">
          {IS_WEB
            ? "Saved only in this browser on this phone, never uploaded."
            : "Saved only on this phone, never uploaded."}
        </AppText>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gapTop: { marginTop: 4 },
  emptyHeader: { flexDirection: "row", gap: 14 },
  emptyIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  actions: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8, marginTop: 16 },
  actionButton: { minHeight: 44, paddingHorizontal: 16 },
  cardFace: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.8 },
  number: { letterSpacing: 1.5, fontVariant: ["tabular-nums"] },
  showButton: { marginTop: 14 },
  footer: { flexDirection: "row", alignItems: "center", marginTop: 6, gap: 8 },
  form: { gap: 12, paddingBottom: 8 },
});
