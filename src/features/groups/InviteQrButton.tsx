import { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { QrCode } from "@/components/ui/QrCode";
import { Sheet } from "@/components/ui/Sheet";

import { inviteLink } from "./invite-link";
import type { Group } from "./types";

type InviteQrButtonProps = {
  group: Group;
  variant?: "secondary" | "plain";
};

// "Show QR code" for inviting someone standing next to you: they scan it with their camera
// (Scan QR code in Campus Radar, or the phone's Camera app, which opens the invite page).
export function InviteQrButton({ group, variant = "plain" }: InviteQrButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { width } = useWindowDimensions();
  // Big enough to scan from arm's length, small enough to fit the sheet (520 pt column on the web).
  const size = Math.min(width - 96, 300);

  return (
    <>
      <Button title="Show QR code" variant={variant} onPress={() => setIsOpen(true)} />
      <Sheet
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title={`Join "${group.name}"`}
        subtitle="Let your friend scan this with their phone's camera, or with Scan QR code in Campus Radar."
      >
        <View style={styles.body}>
          <QrCode
            value={inviteLink(group.inviteCode)}
            size={size}
            accessibilityLabel={`QR code to join ${group.name}`}
          />
          <AppText variant="caption" style={styles.caption}>
            Code {group.inviteCode}
          </AppText>
        </View>
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: "center", gap: 12, paddingBottom: 8 },
  caption: { textAlign: "center" },
});
