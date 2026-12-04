import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ScrollViewInstance,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

import { AppText } from "./AppText";
import { useKeepFocusedInputVisible } from "./use-keep-focused-input-visible";
import { sheetOffset, shouldCloseSheet, shouldStartSheetDrag } from "./sheet-gesture";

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
// it down closes it. Built on React Native's Modal, PanResponder and Animated, so no extra
// library is needed (gesture-handler would need its own root view inside every Modal).
export function Sheet({ isOpen, onClose, title, subtitle, children }: SheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  // useState instead of useRef so the value isn't read from a ref during render.
  const [dragY] = useState(() => new Animated.Value(0));
  // Read only inside the touch handlers below, never while rendering.
  const scrollOffset = useRef(0);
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

  // Created once: a new PanResponder in the middle of a drag (e.g. a realtime update re-rendering
  // the screen) would lose the gesture. The refs are only read when a touch happens, which the
  // React Compiler lint can't see, hence the disable.
  // eslint-disable-next-line react-hooks/refs
  const [panResponder] = useState(() => {
    const springBack = () =>
      Animated.spring(dragY, { toValue: 0, bounciness: 0, useNativeDriver: USE_NATIVE_DRIVER }).start();
    return PanResponder.create({
      // "Capture" so a drag that starts on a button still moves the sheet; taps and scrolling
      // are left alone by shouldStartSheetDrag.
      onMoveShouldSetPanResponderCapture: (_event, { dx, dy }) =>
        shouldStartSheetDrag(dx, dy, scrollOffset.current),
      onPanResponderMove: (_event, { dy }) => dragY.setValue(sheetOffset(dy)),
      onPanResponderRelease: (_event, { dy, vy }) => {
        if (shouldCloseSheet(dy, vy)) latestOnClose.current();
        else springBack();
      },
      onPanResponderTerminate: springBack,
    });
  });

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      {/* "padding" on Android too: apps there are drawn edge to edge, so the window no longer
          shrinks for the keyboard and the sheet has to make room itself. The sheet fills the
          whole screen, so no offset is needed. The web's browser handles the keyboard itself. */}
      <KeyboardAvoidingView style={styles.fill} behavior={IS_WEB ? undefined : "padding"}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: colors.overlay }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <Animated.View
          {...panResponder.panHandlers}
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
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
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
