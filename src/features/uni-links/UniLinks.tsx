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

// Stud.IP and TUNE side by side (#228): two small buttons rather than two full rows, so the
// library card below stays in view when the tab opens at a counter.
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
      // Stud.IP and TUNE (an in-app browser on iPhones keeps its own, empty sign-in).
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
      <View style={styles.text}>
        <AppText variant="heading" numberOfLines={1}>
          {link.name}
        </AppText>
        {/* No line limit: German and large text sizes need a third line. */}
        <AppText variant="caption">{what}</AppText>
      </View>
      <Icon name={{ ios: "arrow.up.right", android: "open_in_new" }} size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12 },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    minHeight: 44,
    padding: 14,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, gap: 2 },
});
