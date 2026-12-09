import { Tabs } from "expo-router";
import type { SymbolViewProps } from "expo-symbols";
import { StyleSheet, View, type ColorValue } from "react-native";

import { Icon } from "@/components/Icon";
import { RaisedTabIcon, raisedTabIconSlotStyle } from "@/components/ui/RaisedTabIcon";
import { useEveryoneQuestionOnStart } from "@/features/everyone/use-everyone-question-on-start";
import { useMyFriends } from "@/features/friends/MyFriendsProvider";
import { useNotificationTaps } from "@/features/notifications/use-notification-taps";
import { useWhatsNewOnStart } from "@/features/whats-new/use-whats-new-on-start";
import { navigationStrings } from "@/lib/i18n/navigation-strings";
import { useStrings } from "@/lib/i18n/strings";
import { useTheme } from "@/theme/ThemeProvider";

// The radar is the home screen even though it isn't the first tab: without this, opening the app
// (or the router's fallback to "(tabs)" after signing in) would land on the first tab, Groups.
export const unstable_settings = {
  anchor: "index",
};

// The main part of the app, for people with a group, a friend or a friend request (#97):
// Groups · Mensa · Radar · Wallet · Settings, with the radar as a raised round button in the
// middle. New campus features get their own tab here, like the Mensa menu (#28, owner's pick
// over a card on the radar) and the Wallet (owner's pick over a row in Settings: it's shown at
// a counter, so one tap away). Five is the most a tab bar holds; a further campus feature goes
// inside one of these tabs.
export default function TabsLayout() {
  const { colors } = useTheme();
  const s = useStrings(navigationStrings);
  // A dot on Groups while a friend request waits for your answer (#97).
  const { incoming } = useMyFriends();
  const requestCount = incoming.length;
  // Once after an update: the newest features as a few cards, over the radar (#87).
  useWhatsNewOnStart();
  // Once: "Show you in Everyone?" (#159), after the tour.
  useEveryoneQuestionOnStart();
  // A tap on a friend request notification opens Groups (#99), once the tabs are here.
  useNotificationTaps();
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
          title: s.groups,
          tabBarAccessibilityLabel: requestCount === 0 ? s.groups : s.groupsWithRequests(requestCount),
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: "person.3", android: "groups" }} color={color} hasDot={requestCount > 0} />
          ),
        }}
      />
      <Tabs.Screen
        name="mensa"
        options={{
          title: s.mensa,
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: "fork.knife", android: "restaurant" }} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          // The radar draws its own headline.
          headerShown: false,
          title: s.radar,
          tabBarLabel: s.radar,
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
        name="wallet"
        options={{
          title: s.wallet,
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: "wallet.pass", android: "wallet" }} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: s.settings,
          tabBarIcon: ({ color }) => (
            <TabIcon name={{ ios: "gearshape", android: "settings" }} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

function TabIcon(props: { name: SymbolViewProps["name"]; color: ColorValue; hasDot?: boolean }) {
  const { colors } = useTheme();
  return (
    <View>
      <Icon name={props.name} color={props.color} size={24} />
      {/* Something waits for you here. The tab's label says it for screen readers. */}
      {props.hasDot === true && (
        <View style={[styles.dot, { backgroundColor: colors.danger, borderColor: colors.surface }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  dot: { position: "absolute", top: -2, right: -4, width: 11, height: 11, borderRadius: 6, borderWidth: 2 },
});
