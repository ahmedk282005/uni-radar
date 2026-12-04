import { useEffect, useRef, type RefObject } from "react";
import { Keyboard, TextInput, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from "react-native";

import { IS_WEB } from "@/lib/platform";

import { keyboardOverlap } from "./keyboard-overlap";

// Waits for the keyboard-avoiding padding to be laid out before measuring, so the scroll
// view has already shrunk to the space above the keyboard.
const SETTLE_MS = 150;

// After the keyboard opens, scrolls the field you're typing in up until it sits above the
// keyboard. Android usually does this by itself once the scroll view shrinks, but not
// always (e.g. when the field was already hidden before it shrank), so this is the safety net.
// The web is left alone: the phone's browser scrolls the page itself.
export function useKeepFocusedInputVisible(scrollRef: RefObject<ScrollViewInstance | null>) {
  const scrollY = useRef(0);

  useEffect(() => {
    if (IS_WEB) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const subscription = Keyboard.addListener("keyboardDidShow", (event) => {
      const keyboardTop = event.endCoordinates.screenY;
      clearTimeout(timer);
      timer = setTimeout(() => {
        const input = TextInput.State.currentlyFocusedInput();
        const scrollView = scrollRef.current;
        if (input === undefined || input === null || scrollView === null) return;
        input.measureInWindow((_x, y, _width, height) => {
          const overlap = keyboardOverlap(y + height, keyboardTop);
          if (overlap > 0) scrollView.scrollTo({ y: scrollY.current + overlap, animated: true });
        });
      }, SETTLE_MS);
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [scrollRef]);

  // Pass to the scroll view's onScroll so the hook knows where it currently is.
  return (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollY.current = event.nativeEvent.contentOffset.y;
  };
}
