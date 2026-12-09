import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui/AppText";
import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { EmojiAvatar } from "./EmojiAvatar";
import { strangersLine, strangersPreview } from "./everyone";

type StrangersRowProps = {
  // Everyone at uni you don't know, as avatars (sorted by avatar, not by arrival).
  avatars: string[];
};

// The last row of "At uni now" on Everyone (#122): the people you don't know in one line instead
// of a row each, "🦊 🐼 🐸 +25 · 28 people you don't know". No names, no times, nothing to tap.
export function StrangersRow({ avatars }: StrangersRowProps) {
  const { colors } = useTheme();
  const common = useStrings(commonStrings);
  const preview = strangersPreview(avatars);
  const line = strangersLine(avatars.length);

  return (
    <View style={styles.row} accessible accessibilityLabel={common.atUni(line)}>
      <View style={styles.stack}>
        {preview.avatars.map((avatar, index) => (
          <View
            key={`${avatar}${index}`}
            style={[styles.bubble, index > 0 && styles.overlap, { borderColor: colors.surface, zIndex: preview.avatars.length - index }]}
          >
            <EmojiAvatar avatar={avatar} size={36} />
          </View>
        ))}
        {preview.more > 0 && (
          <View style={[styles.bubble, styles.overlap, styles.more, { borderColor: colors.surface, backgroundColor: colors.surfaceMuted }]}>
            <AppText variant="caption" tone="default" style={styles.moreText}>
              +{preview.more}
            </AppText>
          </View>
        )}
      </View>
      <AppText variant="caption" style={styles.text}>
        {line}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, minHeight: 68 },
  stack: { flexDirection: "row", alignItems: "center" },
  bubble: { borderWidth: 2.5, borderRadius: 999 },
  overlap: { marginLeft: -12 },
  more: { width: 41, height: 41, alignItems: "center", justifyContent: "center" },
  moreText: { fontWeight: "700" },
  text: { flex: 1 },
});
