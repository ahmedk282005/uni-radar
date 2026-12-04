import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
  type HostInstance,
  type ScrollViewInstance,
  type ScrollViewProps,
} from "react-native";

import { IS_WEB } from "@/lib/platform";

import { useKeepFocusedInputVisible } from "./use-keep-focused-input-visible";

// A ScrollView for screens with text fields: the field you're typing in stays visible above
// the keyboard.
//
// Why it's needed: Android apps are drawn edge to edge, so the window no longer shrinks when
// the keyboard opens and a plain ScrollView keeps its content behind the keyboard.
// KeyboardAvoidingView adds padding the size of the keyboard instead. It compares its own
// position with the keyboard's, but only knows its position inside its parent; measuring
// where it starts on screen (below the header) and passing that as the offset makes the
// padding exactly the part the keyboard covers, on every screen.
export function KeyboardScrollView({ onScroll, children, ...rest }: ScrollViewProps) {
  const wrapperRef = useRef<HostInstance>(null);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [topOnScreen, setTopOnScreen] = useState(0);
  const trackScroll = useKeepFocusedInputVisible(scrollRef);

  const scrollView = (
    <ScrollView
      ref={scrollRef}
      // A tap on a button while the keyboard is open presses it, instead of only closing the keyboard.
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      {...rest}
      onScroll={(event) => {
        trackScroll(event);
        onScroll?.(event);
      }}
    >
      {children}
    </ScrollView>
  );

  // The phone's browser moves the page for the keyboard by itself.
  if (IS_WEB) return scrollView;

  return (
    <View
      ref={wrapperRef}
      style={styles.fill}
      onLayout={() => wrapperRef.current?.measureInWindow((_x, y) => setTopOnScreen(y))}
    >
      <KeyboardAvoidingView style={styles.fill} behavior="padding" keyboardVerticalOffset={topOnScreen}>
        {scrollView}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
