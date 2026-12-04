import { useMemo } from "react";
import { View } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

import { qrShape } from "./qr-matrix";

// Quiet zone around the code, in modules. The QR standard asks for 4; scanners need it to find
// where the code starts.
const MARGIN = 4;

type QrCodeProps = {
  value: string;
  // Outer width and height in points, white margin included.
  size: number;
  accessibilityLabel: string;
};

// A QR code drawn with plain Views, so it needs no SVG library (one less native module).
export function QrCode({ value, size, accessibilityLabel }: QrCodeProps) {
  const { colors } = useTheme();
  const shape = useMemo(() => qrShape(value), [value]);
  const cell = size / (shape.size + MARGIN * 2);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size, backgroundColor: colors.qrLight, borderRadius: cell * 2 }}
    >
      {shape.runs.map((run) => (
        <View
          key={`${run.row}-${run.start}`}
          style={{
            position: "absolute",
            top: (run.row + MARGIN) * cell,
            left: (run.start + MARGIN) * cell,
            width: run.length * cell,
            // A hair taller than a cell, so rows never show thin light seams between them.
            height: cell + 0.5,
            backgroundColor: colors.qrDark,
          }}
        />
      ))}
    </View>
  );
}
