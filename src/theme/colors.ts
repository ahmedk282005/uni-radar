// The app's colours, light and dark. Inspired by TUHH's web palette (turquoise #00C1D4, dark
// teal #005E73, mint #5AFFC5) without copying its logo or layout: Campus Radar is not an official
// TUHH app and must not look like one.
//
// Every colour used in the app comes from here, so dark mode can never miss a spot. Text colours
// are picked for at least 4.5:1 contrast on `background` and `surface`.
export type ThemeColors = {
  // Screen background, and cards/rows on top of it.
  background: string;
  surface: string;
  // Inputs, chips, the "not at uni" avatars, the track of a segmented switch.
  surfaceMuted: string;
  // The selected part of a segmented switch, raised above its `surfaceMuted` track: white in
  // light mode, a lighter grey in dark mode (`surface` would sink below the track there).
  raised: string;
  border: string;
  // The track of a switch that is off: a control, so at least 3:1 against what it sits on
  // (`border` is too faint for that).
  controlOff: string;
  // The knob of a switch that is off: light in both modes, so it stands out from the track
  // and from a dark card it overhangs.
  controlOffThumb: string;
  text: string;
  textMuted: string;
  // Buttons, links, the selected tab and chip.
  primary: string;
  onPrimary: string;
  // Decoration only (rings, highlights): too light for text on white.
  accent: string;
  accentSoft: string;
  // The thin rings of the round radar (decoration).
  radarRing: string;
  // "At uni": the one colour that means someone is here.
  here: string;
  hereSoft: string;
  unknown: string;
  hidden: string;
  danger: string;
  // Dims the screen behind a sheet.
  overlay: string;
  // QR codes stay dark on white in dark mode too: many scanners can't read inverted codes.
  qrDark: string;
  qrLight: string;
  // Text and buttons drawn over the live camera picture, which is dark-ish in either mode.
  onCamera: string;
  cameraShade: string;
  // The radar's hero (#300, design "Sonar", owner's pick Dec 11): a deep teal panel behind the
  // switch, the count and the radar, glowing turquoise in the middle. Dark in both modes, so what
  // sits on it is white (≥ 7:1 on `hero`). The glow is decoration behind the radar's middle and
  // has faded back to `hero` where text sits.
  hero: string;
  heroGlow: string;
  onHero: string;
  onHeroMuted: string;
  // The radar's rings and the switch's track on the hero.
  heroRing: string;
  heroTrack: string;
  // Under the faces, the "I'm here" button and the selected switch part on the hero.
  heroShadow: string;
};

export const lightColors: ThemeColors = {
  background: "#F3F6F7",
  surface: "#FFFFFF",
  surfaceMuted: "#E6EDEF",
  raised: "#FFFFFF",
  border: "#D9E2E5",
  controlOff: "#6F848A",
  controlOffThumb: "#FFFFFF",
  text: "#10242A",
  textMuted: "#4F656C",
  primary: "#005E73",
  onPrimary: "#FFFFFF",
  accent: "#00C1D4",
  accentSoft: "#DDF4F7",
  radarRing: "#C4DDE2",
  here: "#087A54",
  hereSoft: "#DCF5EA",
  unknown: "#9A5800",
  hidden: "#6650C0",
  danger: "#B3261E",
  overlay: "rgba(8, 20, 24, 0.5)",
  qrDark: "#00262E",
  qrLight: "#FFFFFF",
  onCamera: "#FFFFFF",
  cameraShade: "rgba(0, 0, 0, 0.55)",
  hero: "#005E73",
  heroGlow: "#0796AA",
  onHero: "#FFFFFF",
  onHeroMuted: "rgba(255, 255, 255, 0.86)",
  heroRing: "rgba(255, 255, 255, 0.38)",
  heroTrack: "rgba(255, 255, 255, 0.2)",
  heroShadow: "rgba(0, 32, 40, 0.3)",
};

export const darkColors: ThemeColors = {
  background: "#0A1417",
  surface: "#122025",
  surfaceMuted: "#1B2D33",
  raised: "#2E464D",
  border: "#25393F",
  controlOff: "#62787F",
  controlOffThumb: "#E6F0F2",
  text: "#E6F0F2",
  textMuted: "#9BB0B6",
  primary: "#00C1D4",
  onPrimary: "#00262E",
  accent: "#00C1D4",
  accentSoft: "#0D343B",
  radarRing: "#21414A",
  here: "#5AFFC5",
  hereSoft: "#103A2E",
  unknown: "#F2B84B",
  hidden: "#B6A8F7",
  danger: "#FF8A80",
  overlay: "rgba(0, 0, 0, 0.6)",
  qrDark: "#00262E",
  qrLight: "#FFFFFF",
  onCamera: "#FFFFFF",
  cameraShade: "rgba(0, 0, 0, 0.55)",
  hero: "#0C3640",
  heroGlow: "#0F6372",
  onHero: "#FFFFFF",
  onHeroMuted: "rgba(255, 255, 255, 0.82)",
  heroRing: "rgba(255, 255, 255, 0.24)",
  heroTrack: "rgba(255, 255, 255, 0.12)",
  heroShadow: "rgba(0, 0, 0, 0.45)",
};

// Avatar backgrounds: mid tones that carry white initials in both modes (contrast ≥ 4.5:1).
export const AVATAR_COLORS = [
  "#C2410C",
  "#0B7285",
  "#862E9C",
  "#2B8A3E",
  "#1864AB",
  "#A61E4D",
  "#5F3DC4",
  "#8A5A00",
] as const;
