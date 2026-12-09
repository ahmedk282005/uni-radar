import { useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";

import { Icon } from "@/components/Icon";
import { haptic } from "@/lib/haptics";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText, type TextVariant } from "./AppText";
import { Button } from "./Button";
import { Sheet } from "./Sheet";
import { titleVerticalMargin } from "./title-tuck";

// What an ⓘ explains: the sheet's title and one or more short paragraphs.
export type InfoText = {
  title: string;
  text: string | string[];
};

// The visible circle is small; the touch area around it is the usual 44 pt. Sideways it reaches
// over the gap and the end of the title (negative margin), so the ⓘ sits close to its title.
// Not upwards or downwards: a phone only delivers touches inside the parent view's bounds.
const ICON_SIZE = 18;
const TOUCH_SIZE = 44;
const OUTSET = (TOUCH_SIZE - ICON_SIZE) / 2;

// A small ⓘ next to a title that opens a short explanation in a sheet (#117). Explanations used
// to be paragraphs under every card and row; most people read them once, after that they were
// just noise. Text that says what is happening *now* ("Paused: location is off") stays visible.
export function InfoButton({ title, text }: InfoText) {
  const { colors } = useTheme();
  const common = useStrings(commonStrings);
  const [isOpen, setIsOpen] = useState(false);
  const paragraphs = typeof text === "string" ? [text] : text;

  return (
    <>
      <Pressable
        onPress={() => {
          haptic("tap");
          setIsOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={common.moreAbout(title)}
        style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
      >
        <Icon name={{ ios: "info.circle", android: "info" }} size={ICON_SIZE} color={colors.textMuted} />
      </Pressable>
      {/* Mounted only while open: Settings alone has half a dozen of these. */}
      {isOpen && (
        <Sheet isOpen onClose={() => setIsOpen(false)} title={title}>
          {paragraphs.map((paragraph) => (
            <AppText key={paragraph} variant="body">
              {paragraph}
            </AppText>
          ))}
          <Button title={common.gotIt} variant="secondary" onPress={() => setIsOpen(false)} style={styles.done} />
        </Sheet>
      )}
    </>
  );
}

// A title with its ⓘ right after it, for rows and cards: "Ghost mode ⓘ". The row is as tall as
// the ⓘ's touch area (44 pt); where the parent has padding to spare, `tuck` pulls it back to the
// title's own height, so the card looks as it did without the ⓘ.
export function TitleWithInfo({
  title,
  info,
  variant = "bodyStrong",
  tuck = false,
  style,
}: {
  title: string;
  info: InfoText;
  variant?: TextVariant;
  tuck?: boolean;
  style?: ViewStyle;
}) {
  // How many lines the title takes (known after the first layout). A title that wraps must not
  // be tucked: see title-tuck.ts.
  const [lineCount, setLineCount] = useState(1);
  return (
    <View style={[styles.titleRow, { marginVertical: titleVerticalMargin(tuck, lineCount) }, style]}>
      {/* flexShrink: a long title wraps instead of pushing the ⓘ off the card. */}
      <AppText variant={variant} style={styles.title} onTextLayout={(event) => setLineCount(event.nativeEvent.lines.length)}>
        {title}
      </AppText>
      <InfoButton title={info.title} text={info.text} />
    </View>
  );
}

const styles = StyleSheet.create({
  touch: {
    width: TOUCH_SIZE,
    height: TOUCH_SIZE,
    marginHorizontal: -OUTSET,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: { opacity: 0.5 },
  done: { marginTop: 8 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { flexShrink: 1 },
});
