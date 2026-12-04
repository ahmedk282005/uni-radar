import { Tabs } from "expo-router";
import type { SymbolViewProps } from "expo-symbols";
import type { ColorValue } from "react-native";

import { Icon } from "@/components/Icon";
import { useTheme } from "@/theme/ThemeProvider";

// The main part of the app, for people in at least one group. New campus features (student
// ID, calendar, …) get their own tab here.
export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { color: colors.text, fontWeight: "800" },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          // The radar draws its own headline.
          headerShown: false,
          title: "Radar",
          tabBarLabel: "Radar",
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: "dot.radiowaves.left.and.right", android: "radar" }} color={color} />
          ),
        }}
      />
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
