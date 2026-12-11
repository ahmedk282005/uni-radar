import { StyleSheet, Text, type TextProps } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";
import type { ThemeColors } from "@/theme/colors";

// The app's type scale. System fonts (SF Pro / Roboto): they read best on each phone and cost
// nothing to load.
const VARIANTS = StyleSheet.create({
  hero: { fontSize: 30, lineHeight: 34, fontWeight: "800", letterSpacing: -0.5 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "800", letterSpacing: -0.3 },
  heading: { fontSize: 17, lineHeight: 22, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: "600" },
  caption: { fontSize: 14, lineHeight: 19 },
  label: { fontSize: 13, lineHeight: 17, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase" },
});

export type TextVariant = keyof typeof VARIANTS;
type TextTone = "default" | "muted" | "primary" | "here" | "danger" | "onPrimary" | "onHero" | "onHeroMuted";

const TONE_COLOR: Record<TextTone, keyof ThemeColors> = {
  default: "text",
  muted: "textMuted",
  primary: "primary",
  here: "here",
  danger: "danger",
  onPrimary: "onPrimary",
  // On the radar's teal hero (RadarHero).
  onHero: "onHero",
  onHeroMuted: "onHeroMuted",
};

type AppTextProps = TextProps & {
  variant?: TextVariant;
  tone?: TextTone;
};

// Every text in the app: always has a colour from the theme, so dark mode never shows black on
// black.
export function AppText({ variant = "body", tone, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  // Captions and labels are secondary information unless a tone says otherwise.
  const defaultTone: TextTone = variant === "caption" || variant === "label" ? "muted" : "default";
  const color = colors[TONE_COLOR[tone ?? defaultTone]];
  return <Text {...rest} style={[VARIANTS[variant], { color }, style]} />;
}
