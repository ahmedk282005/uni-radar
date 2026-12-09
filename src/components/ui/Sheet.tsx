import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
  ScrollView,
  usePanGesture,
} from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { commonStrings } from "@/lib/i18n/common-strings";
import { useStrings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";
import {
  SIDEWAYS_LIMIT,
  START_DISTANCE,
  sheetDragOffset,
  shouldCloseSheet,
  shouldStartSheetDrag,
} from "./sheet-gesture";
import { useKeepFocusedInputVisible } from "./use-keep-focused-input-visible";

// The web has no native animation driver; using it there only prints a warning.
const USE_NATIVE_DRIVER = !IS_WEB;

type SheetProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
};

// A panel that slides up from the bottom. Tapping the dimmed area, the back button or dragging
// it down from anywhere on the sheet closes it.
//
// The drag uses react-native-gesture-handler (already part of the app) instead of React Native's
// PanResponder: on Android the native scroll view inside the sheet claimed every vertical drag
// before PanResponder could, so the sheet never closed on phones (#14). Gesture-handler decides on
// the native side and lets dragging and scrolling run side by side. A Modal is a separate window
// on Android, so it needs its own GestureHandlerRootView.
// The web version keeps PanResponder: in a phone browser a touch drag on gesture-handler's web
// version is taken over by the browser's own scrolling, while PanResponder works there.
export function Sheet({ isOpen, onClose, title, subtitle, children }: SheetProps) {
  const { colors } = useTheme();
  const common = useStrings(commonStrings);
  const insets = useSafeAreaInsets();

  // useState instead of useRef so the value isn't read from a ref during render.
  const [dragY] = useState(() => new Animated.Value(0));
  // Read and written only inside the touch handlers below, never while rendering.
  const scrollOffset = useRef(0);
  const translationAtTop = useRef<number | null>(null);
  const latestOnClose = useRef(onClose);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const trackScroll = useKeepFocusedInputVisible(scrollRef);

  // A reopened sheet starts at its resting place, even if it was dragged away last time.
  useEffect(() => {
    if (isOpen) dragY.setValue(0);
  }, [isOpen, dragY]);

  useEffect(() => {
    latestOnClose.current = onClose;
  }, [onClose]);

  const springBack = () =>
    Animated.spring(dragY, { toValue: 0, bounciness: 0, useNativeDriver: USE_NATIVE_DRIVER }).start();

  const pan = usePanGesture({
    enabled: !IS_WEB,
    // Plain JS callbacks: the work per frame is tiny and it needs the refs above.
    disableReanimated: true,
    runOnJS: true,
    // Only a downward drag takes over; taps and sideways swipes stay with what's under the finger.
    activeOffsetY: START_DISTANCE,
    failOffsetX: [-SIDEWAYS_LIMIT, SIDEWAYS_LIMIT],
    onActivate: () => {
      translationAtTop.current = scrollOffset.current <= 0 ? 0 : null;
    },
    onUpdate: (event) => {
      // Scrolled down, the drag first scrolls the content back up; the sheet follows the finger
      // from the moment the content reaches its top.
      if (translationAtTop.current === null && scrollOffset.current <= 0) {
        translationAtTop.current = event.translationY;
      }
      dragY.setValue(sheetDragOffset(event.translationY, translationAtTop.current));
    },
    onDeactivate: (event) => {
      const offset = sheetDragOffset(event.translationY, translationAtTop.current);
      translationAtTop.current = null;
      if (shouldCloseSheet(offset, event.velocityY)) latestOnClose.current();
      else springBack();
    },
  });

  // Web only. Created once: a new PanResponder in the middle of a drag (e.g. a realtime update
  // re-rendering the screen) would lose the gesture. The refs are only read when a touch happens,
  // which the React Compiler lint can't see, hence the disable.
  // eslint-disable-next-line react-hooks/refs
  const [webPanResponder] = useState(() =>
    PanResponder.create({
      // "Capture" so a drag that starts on a button still moves the sheet; taps and scrolling
      // are left alone by shouldStartSheetDrag.
      onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) =>
        shouldStartSheetDrag(dx, dy, scrollOffset.current),
      onPanResponderMove: (_event, { dy }) => dragY.setValue(sheetDragOffset(dy, 0)),
      // PanResponder measures speed in points per millisecond.
      onPanResponderRelease: (_event, { dy, vy }) => {
        if (shouldCloseSheet(sheetDragOffset(dy, 0), vy * 1000)) latestOnClose.current();
        else springBack();
      },
      onPanResponderTerminate: () => springBack(),
    }),
  );

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <GestureHandlerRootView style={styles.fill}>
        {/* "padding" on Android too: apps there are drawn edge to edge, so the window no longer
            shrinks for the keyboard and the sheet has to make room itself. The sheet fills the
            whole screen, so no offset is needed. The web's browser handles the keyboard itself. */}
        <KeyboardAvoidingView style={styles.bottom} behavior={IS_WEB ? undefined : "padding"}>
          <Pressable
            style={[styles.backdrop, { backgroundColor: colors.overlay }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={common.close}
          />
          <GestureDetector gesture={pan}>
            <Animated.View
              {...(IS_WEB ? webPanResponder.panHandlers : {})}
              style={[
                styles.sheet,
                {
                  backgroundColor: colors.surface,
                  paddingBottom: Math.max(insets.bottom, 16) + 8,
                  transform: [{ translateY: dragY }],
                },
              ]}
            >
              <View style={[styles.handle, { backgroundColor: colors.border }]} />
              <ScrollView
                // Scrolling the content and dragging the sheet can happen in the same move.
                simultaneousWith={pan}
                keyboardShouldPersistTaps="handled"
                bounces={false}
                ref={scrollRef}
                scrollEventThrottle={16}
                onScroll={(event) => {
                  scrollOffset.current = event.nativeEvent.contentOffset.y;
                  trackScroll(event);
                }}
              >
                <AppText variant="title" accessibilityRole="header">
                  {title}
                </AppText>
                {subtitle !== undefined && (
                  <AppText variant="caption" style={styles.subtitle}>
                    {subtitle}
                  </AppText>
                )}
                <View style={styles.content}>{children}</View>
              </ScrollView>
            </Animated.View>
          </GestureDetector>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottom: { flex: 1, justifyContent: "flex-end" },
  backdrop: StyleSheet.absoluteFill,
  sheet: {
    maxHeight: "88%",
    // On the web, as wide as the app's phone-sized column (root layout), not the whole window.
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 10,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  handle: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, marginBottom: 16 },
  subtitle: { marginTop: 4 },
  content: { marginTop: 16, gap: 10 },
});
