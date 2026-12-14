import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { whatsNewStrings } from "@/features/whats-new/strings";
import { TourPage } from "@/features/whats-new/TourPage";
import { cardsFor, latestTour } from "@/features/whats-new/tours";
import { TOUR_PLATFORM } from "@/features/whats-new/whats-new-storage";
import { useStrings } from "@/lib/i18n/strings";
import { useReduceMotion } from "@/lib/reduce-motion";
import { useTheme } from "@/theme/ThemeProvider";

// "What's new" (#87): the newest features as a few cards to swipe through (or tap Next / Back). Opens
// by itself once after an update (use-whats-new-on-start.ts) and from Settings → Help & info.
export default function WhatsNew() {
  const { colors } = useTheme();
  const s = useStrings(whatsNewStrings);
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  // Set when it opens by itself after an update: skip cards that phone already saw (`firstIn`).
  const { seen } = useLocalSearchParams<{ seen?: string }>();
  const tour = latestTour();
  const cards = tour === null ? [] : cardsFor(tour, TOUR_PLATFORM, typeof seen === "string" ? seen : null);
  // Measured, not the window's width: on a laptop the web version is a phone-sized column.
  const [pageWidth, setPageWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const indexRef = useRef(0);

  // After a rotation or a resized browser window the pages change width: stay on the same card.
  useEffect(() => {
    scrollRef.current?.scrollTo({ x: indexRef.current * pageWidth, animated: false });
  }, [pageWidth]);

  if (cards.length === 0) {
    return <Redirect href="/" />;
  }

  const isLast = index === cards.length - 1;

  function close() {
    // Opened by a link or a reload on the web, there is no screen to go back to.
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  function goTo(next: number) {
    // The dots and the button follow the scroll position (handleScroll), also while it moves.
    scrollRef.current?.scrollTo({ x: next * pageWidth, animated: !reduceMotion });
  }

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    if (pageWidth === 0) {
      return;
    }
    const page = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
    const clamped = Math.min(cards.length - 1, Math.max(0, page));
    indexRef.current = clamped;
    setIndex(clamped);
  }

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={styles.top}>
        <AppText variant="label" tone="primary">
          {s.whatsNew}
        </AppText>
        {!isLast && <Button title={s.skip} variant="plain" onPress={close} />}
      </View>

      <View style={styles.pages} onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}>
        {pageWidth > 0 && (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            bounces={false}
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={handleScroll}
          >
            {cards.map((card) => (
              <TourPage key={card.id} card={card} width={pageWidth} />
            ))}
          </ScrollView>
        )}
      </View>

      <View style={styles.dots} accessibilityLabel={s.cardOf(index + 1, cards.length)}>
        {cards.map((card, cardIndex) => (
          <View
            key={card.id}
            style={[
              styles.dot,
              { backgroundColor: cardIndex === index ? colors.primary : colors.border },
              cardIndex === index && styles.dotActive,
            ]}
          />
        ))}
      </View>

      <View style={styles.buttons}>
        {index > 0 && (
          <View style={styles.buttonHalf}>
            <Button title={s.back} variant="secondary" onPress={() => goTo(index - 1)} />
          </View>
        )}
        <View style={styles.buttonHalf}>
          {isLast ? (
            <Button title={s.letsGo} onPress={close} />
          ) : (
            <Button title={s.next} onPress={() => goTo(index + 1)} />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: 28,
    paddingRight: 12,
  },
  pages: { flex: 1 },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 8, marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  dotActive: { width: 24 },
  // Back appears from the second card on; both buttons then share the row equally.
  buttons: { flexDirection: "row", gap: 12, paddingHorizontal: 24, paddingBottom: 24 },
  buttonHalf: { flex: 1 },
});
