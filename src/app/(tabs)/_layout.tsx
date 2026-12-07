import { Tabs } from "expo-router";
import type { SymbolViewProps } from "expo-symbols";
import type { ColorValue } from "react-native";

import { Icon } from "@/components/Icon";
import { RaisedTabIcon, raisedTabIconSlotStyle } from "@/components/ui/RaisedTabIcon";
import { useWhatsNewOnStart } from "@/features/whats-new/use-whats-new-on-start";
import { useTheme } from "@/theme/ThemeProvider";

// The radar is the home screen even though it isn't the first tab: without this, opening the app
// (or the router's fallback to "(tabs)" after signing in) would land on the first tab, Groups.
export const unstable_settings = {
  anchor: "index",
};

// The main part of the app, for people in at least one group: Groups · Radar · Mensa · Settings,
// with the radar as a raised round button. New campus features (student ID, calendar, …) get
// their own tab here, like the Mensa menu (#28). With four tabs the radar sits second, not in
// the middle (owner's pick: a Mensa tab over a card on the radar).
export default function TabsLayout() {
  const { colors } = useTheme();
  // Once after an update: the newest features as a few cards, over the radar (#87).
  useWhatsNewOnStart();
  return (
    <Tabs
      // Android's back button goes from any other tab to the radar, and from the radar
      // out of the app (the default would go to the first tab).
      backBehavior="initialRoute"
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        // Always label under the icon (also on a wide screen), so the raised circle fits.
        tabBarLabelPosition: "below-icon",
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text, fontWeight: "800" },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="groups"
        options={{
          title: "Groups",
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: "person.3", android: "groups" }} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          // The radar draws its own headline.
          headerShown: false,
          title: "Radar",
          tabBarLabel: "Radar",
          tabBarIconStyle: raisedTabIconSlotStyle,
          tabBarIcon: ({ focused }) => (
            <RaisedTabIcon
              name={{ ios: "dot.radiowaves.left.and.right", android: "radar" }}
              focused={focused}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="mensa"
        options={{
          title: "Mensa",
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: "fork.knife", android: "restaurant" }} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: "gearshape", android: "settings" }} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

function TabIcon(props: { name: SymbolViewProps["name"]; color: ColorValue }) {
  return <Icon name={props.name} color={props.color} size={24} />;
}
