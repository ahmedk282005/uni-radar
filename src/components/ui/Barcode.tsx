import { useMemo } from "react";
import { PixelRatio, View } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

import { barcodeShape, type BarcodeFormat } from "./barcode-pattern";

type BarcodeProps = {
  format: BarcodeFormat;
  value: string;
  // The most room the code may take, white margin included. It's drawn as wide as fits.
  maxWidth: number;
  height: number;
  accessibilityLabel: string;
};

// A one-dimensional barcode drawn with plain Views, like QrCode: no SVG library needed.
// Every module (the narrowest bar) is a whole number of screen pixels, because a bar that is
// 2.5 pixels wide gets blurred edges, which makes a code harder to read from a screen.
// Always dark on white, also in dark mode: scanners expect dark bars on a light background.
export function Barcode({ format, value, maxWidth, height, accessibilityLabel }: BarcodeProps) {
  const { colors } = useTheme();
  const shape = useMemo(() => barcodeShape(format, value), [format, value]);
  if (shape === null) {
    return null;
  }
  const totalModules = shape.length + shape.quietZone * 2;
  const pixelsPerPoint = PixelRatio.get();
  const modulePixels = Math.max(1, Math.floor((maxWidth * pixelsPerPoint) / totalModules));
  const moduleWidth = modulePixels / pixelsPerPoint;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: totalModules * moduleWidth, height, backgroundColor: colors.qrLight }}
    >
      {shape.bars.map((bar) => (
        <View
          key={bar.start}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: (bar.start + shape.quietZone) * moduleWidth,
            width: bar.width * moduleWidth,
            backgroundColor: colors.qrDark,
          }}
        />
      ))}
    </View>
  );
}
