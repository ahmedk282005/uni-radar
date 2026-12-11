import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { SectionTitle } from "@/components/ui/Card";
import { showMessage } from "@/lib/dialogs";
import { haptic } from "@/lib/haptics";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

import { uniLinksStrings } from "./strings";
import { UNI_LINKS, type UniLink } from "./uni-links";

// Stud.IP, TUNE (#228) and SOGo (#292) side by side: three small tiles rather than three full
// rows, so the library card below stays in view when the tab opens at a counter. A tile is the
// system's name with one or two words under it; the ⓘ says more.
export function UniLinks() {
  const s = useStrings(uniLinksStrings);
  return (
    <View>
      <SectionTitle title={s.title} info={{ title: s.title, text: [s.info] }} />
      <View style={styles.row}>
        {UNI_LINKS.map((link) => (
          <UniLinkButton key={link.id} link={link} />
        ))}
      </View>
    </View>
  );
}

function UniLinkButton({ link }: { link: UniLink }) {
  const { colors } = useTheme();
  const s = useStrings(uniLinksStrings);
  const what = s[link.id];

  async function open() {
    haptic("tap");
    try {
      // The phone's own browser, not an in-app one: that's where people are signed in to
      // Stud.IP, TUNE and SOGo (an in-app browser on iPhones keeps its own, empty sign-in).
      await Linking.openURL(link.url);
    } catch {
      showMessage(s.couldNotOpen, link.url);
    }
  }

  return (
    <Pressable
      onPress={() => void open()}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: pressed ? colors.surfaceMuted : colors.surface, borderColor: colors.border },
      ]}
      accessibilityRole="link"
      accessibilityLabel={s.linkLabel(link.name, what)}
      accessibilityHint={s.opensInBrowser}
    >
      {/* One line, shrinking a little if it must: three tiles share a narrow phone's width. */}
      <AppText variant="heading" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {link.name}
      </AppText>
      <View style={styles.captionRow}>
        {/* No line limit: German and large text sizes need a second line. */}
        <AppText variant="caption" style={styles.caption}>
          {what}
        </AppText>
        <Icon name={{ ios: "arrow.up.right", android: "open_in_new" }} size={16} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  button: {
    flex: 1,
    gap: 2,
    minHeight: 44,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  captionRow: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  caption: { flex: 1 },
});
