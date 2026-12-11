import { Button, Column, Text } from "@expo/ui/jetpack-compose";
import { cornerRadius, fillMaxSize } from "@expo/ui/jetpack-compose/modifiers";
import { createWidget, type WidgetEnvironment } from "expo-widgets";

// Relative, not "@/": see the note at the top of widget-content.ts.
import { widgetStrings } from "./strings";
import { signedOutContent, WIDGET_NAME, type FriendsWidgetProps } from "./widget-content";

// The Android home-screen widget (#29): "Campus Radar · 3 · friends at uni · Updated Tue 14:05".
//
// The "widget" directive turns this function into text at build time. Android draws it later
// in a separate little JavaScript engine (expo-widgets), even while the app is closed, so the
// function can only use its props, the components and modifiers imported above (they exist
// there under the same names) and plain JavaScript: no hooks, no imports of its own, no
// values from outside the function. Colours come in through the props for the same reason.
function FriendsWidget(props: FriendsWidgetProps, environment: WidgetEnvironment) {
  "widget";
  // Props saved by an older version could lack a field; the widget then just asks to open the app.
  // The only words written here instead of in strings.ts (#154), because this engine can't load
  // the tables: this fallback and the app's name, which is the same in English and German.
  const complete = props && props.light && props.dark;
  const colors = complete ? (environment.colorScheme === "dark" ? props.dark : props.light) : null;
  const label = complete ? props.label : "Open Campus Radar";
  const hasCount = complete && props.count !== "";
  // The whole widget is one button: a tap opens the app (plugins/with-home-screen-widget.js).
  return (
    <Button
      colors={colors ? { containerColor: colors.background, contentColor: colors.text } : {}}
      contentPadding={{ start: 14, top: 12, end: 14, bottom: 12 }}
      modifiers={[fillMaxSize(), cornerRadius(20)]}
    >
      <Column verticalArrangement="center" modifiers={[fillMaxSize()]}>
        <Text color={colors ? colors.muted : undefined} style={{ fontSize: 12, fontWeight: "bold" }} maxLines={1}>
          Campus Radar
        </Text>
        {hasCount ? (
          <Text color={colors ? colors.count : undefined} style={{ fontSize: 34, fontWeight: "bold" }} maxLines={1}>
            {props.count}
          </Text>
        ) : null}
        <Text
          color={colors ? colors.text : undefined}
          style={{ fontSize: hasCount ? 14 : 16, fontWeight: "bold" }}
          maxLines={3}
        >
          {label}
        </Text>
        {complete && props.detail !== "" ? (
          <Text color={colors ? colors.muted : undefined} style={{ fontSize: 11 }} maxLines={1}>
            {props.detail}
          </Text>
        ) : null}
      </Column>
    </Button>
  );
}

// Created when this file loads (the app's start on Android). The build also reads this file, so
// a freshly installed app's widget can show the "Open Campus Radar…" text before the first start.
// That first text is English: the build can't know the phone's language. The app's first refresh
// replaces it.
export const friendsWidget = createWidget<FriendsWidgetProps>(
  WIDGET_NAME,
  FriendsWidget,
  signedOutContent(widgetStrings.en),
);
