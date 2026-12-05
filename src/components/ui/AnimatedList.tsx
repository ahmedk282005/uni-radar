import { Component, type ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { FadeInDown, FadeOut, LayoutAnimationConfig, LinearTransition, ReduceMotion } from "react-native-reanimated";

import { IS_WEB } from "@/lib/platform";
import { useReduceMotion } from "@/lib/reduce-motion";

// Long enough to notice on a phone (the first try, 250 ms with a plain fade, went unseen), still
// short enough that a changed list never makes you wait to read it.
const ENTER_MS = 500;
const LEAVE_MS = 350;
const MOVE_MS = 450;

// `ReduceMotion.Never` because the app decides itself (useReduceMotion): Reanimated's own check
// only reads the setting once, when the app starts.
// New items rise a little as they fade in: movement catches the eye more than a fade alone.
const ENTERING = FadeInDown.duration(ENTER_MS).reduceMotion(ReduceMotion.Never);
const EXITING = FadeOut.duration(LEAVE_MS).reduceMotion(ReduceMotion.Never);
const LAYOUT = LinearTransition.duration(MOVE_MS).reduceMotion(ReduceMotion.Never);

// A list whose items come and go while you look at it: friends arriving, plans, group members
// (#66). Items that are already there when the list first shows up appear at once; only later
// changes animate, so opening a screen never makes you wait for the answer.
export function AnimatedList({ children }: { children: ReactNode }) {
  return <LayoutAnimationConfig skipEntering>{children}</LayoutAnimationConfig>;
}

type ItemProps = { children: ReactNode; style?: StyleProp<ViewStyle> };

// One item of an AnimatedList. Give it the item's `key` (the id, never the index), so the item
// that came or went is the one that fades, and the others slide into their new places. With
// "Remove animations" / Reduce Motion on, it's a plain view: changes simply appear.
export function AnimatedListItem({ children, style }: ItemProps) {
  const reduceMotion = useReduceMotion();
  if (IS_WEB) {
    return (
      <WebListItem style={style} reduceMotion={reduceMotion}>
        {children}
      </WebListItem>
    );
  }
  return (
    <Animated.View
      style={style}
      entering={reduceMotion ? undefined : ENTERING}
      exiting={reduceMotion ? undefined : EXITING}
      layout={reduceMotion ? undefined : LAYOUT}
    >
      {children}
    </Animated.View>
  );
}

// The web version slides items itself. Reanimated's slide compares places on the screen, which
// in a browser goes wrong twice: an item whose own height changed gets stretched (a friend adds a
// note and their picture turns into an oval for a moment), and when the page gets shorter and
// scrolls back, items fly in from where they were on the screen. This one compares where the item
// sits inside its list, right before and right after each update, and only moves it up or down.
// A class because only classes get a "right before the update" step (getSnapshotBeforeUpdate).
class WebListItem extends Component<ItemProps & { reduceMotion: boolean }, object, number | null> {
  // The item's element in the page.
  private node: HTMLElement | null = null;
  private setNode = (node: unknown) => {
    this.node = node as HTMLElement | null;
  };

  // How far from the top of its list the item is before the update (null: don't slide).
  getSnapshotBeforeUpdate(): number | null {
    return this.props.reduceMotion || this.node === null ? null : this.node.offsetTop;
  }

  // Moved? Start it at the old place and let it glide to the new one.
  componentDidUpdate(_props: unknown, _state: unknown, before: number | null) {
    const node = this.node;
    if (before === null || node === null || node.offsetTop === before) {
      return;
    }
    node.animate([{ transform: `translateY(${before - node.offsetTop}px)` }, { transform: "translateY(0)" }], {
      duration: MOVE_MS,
      easing: "ease-in-out",
    });
  }

  render() {
    const { children, style, reduceMotion } = this.props;
    return (
      <Animated.View
        ref={this.setNode}
        style={style}
        entering={reduceMotion ? undefined : ENTERING}
        exiting={reduceMotion ? undefined : EXITING}
      >
        {children}
      </Animated.View>
    );
  }
}
