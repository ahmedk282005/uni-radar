import { Tabs } from "expo-router";
import type { SymbolViewProps } from "expo-symbols";
import type { ColorValue } from "react-native";

import { Icon } from "@/components/Icon";

// The main part of the app, for people in at least one group. New campus features (student
// ID, calendar, …) get their own tab here.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: "#1a73e8" }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Who's at uni",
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
