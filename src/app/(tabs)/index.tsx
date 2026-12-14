import { useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnimatedList, AnimatedListItem } from "@/components/ui/AnimatedList";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card, Divider, SectionTitle } from "@/components/ui/Card";
import { OneAtATime } from "@/components/ui/OneAtATime";
import { useSession } from "@/features/auth/SessionProvider";
import { BuildingPromptCard } from "@/features/building/BuildingPromptCard";
import { CampusCountCard } from "@/features/campus/CampusCountCard";
import { ImHereCorner } from "@/features/campus/ImHereCorner";
import { TapMeter } from "@/features/campus/TapMeter";
import { useCampusCount } from "@/features/campus/use-campus-count";
import { campusStrings } from "@/features/campus/strings";
import { useCampusFloats } from "@/features/campus/use-campus-floats";
import { useCampusMood } from "@/features/campus/use-campus-mood";
import { useEarlyBird } from "@/features/campus/use-early-bird";
import { StrangersRow } from "@/features/everyone/StrangersRow";
import { useStrangersAtUni } from "@/features/everyone/use-strangers-at-uni";
import { FeedbackCard } from "@/features/feedback/FeedbackCard";
import { namesList } from "@/features/friends/friend-list";
import { FriendRequestCards } from "@/features/friends/FriendRequestCards";
import { useMyFriends } from "@/features/friends/MyFriendsProvider";
import { friendStrings } from "@/features/friends/strings";
import { openCampusOn } from "@/features/events/campus-part";
import { FriendsGoingCard } from "@/features/events/FriendsGoingCard";
import { useFriendsGoingToday } from "@/features/events/use-friends-going-today";
import { DetectionCard } from "@/features/geofence/DetectionCard";
import { useMyGroups } from "@/features/groups/MyGroupsProvider";
import { shareInvite } from "@/features/groups/share-invite";
import { openPlansWithoutYou } from "@/features/notifications/missed-nudge";
import { NotificationsCard } from "@/features/notifications/NotificationsCard";
import { currentTip, type TipId } from "@/features/onboarding/coach-tips";
import { CoachTip } from "@/features/onboarding/CoachTip";
import { useOnboarding } from "@/features/onboarding/OnboardingProvider";
import { PhotoPromptCard } from "@/features/photos/PhotoPromptCard";
import { PingSheet } from "@/features/pings/PingSheet";
import { fetchPlans } from "@/features/plans/plans-api";
import { PlansSection } from "@/features/plans/PlansSection";
import type { Plan } from "@/features/plans/types";
import { fetchRadarMembers } from "@/features/presence/fetch-members";
import { FriendRow } from "@/features/presence/FriendRow";
import { GroupPicker } from "@/features/presence/GroupPicker";
import { rememberGhostMode } from "@/features/presence/ghost-mode";
import { buildRadarView, filterHeadline, radarCount, type RadarFilter, type RadarMember } from "@/features/presence/radar";
import { RadarCircle } from "@/features/presence/RadarCircle";
import { RadarFilters } from "@/features/presence/RadarFilters";
import { RadarHero } from "@/features/presence/RadarHero";
import { getDisplayStatus } from "@/features/presence/status-display";
import { StatusSheet } from "@/features/presence/StatusSheet";
import { presenceStrings } from "@/features/presence/strings";
import { useLivePresence } from "@/features/presence/use-live-presence";
import { IphoneSetupCard } from "@/features/status-link/IphoneSetupCard";
import { commonStrings } from "@/lib/i18n/common-strings";
import { strings, useStrings } from "@/lib/i18n/strings";
import { IS_WEB } from "@/lib/platform";
import { useTheme } from "@/theme/ThemeProvider";

// The radar: who is at uni, the answer first, and nobody else (#72: who is in a group is on the
// Groups tab). It opens on Everyone (#122): your groups and friends by name, everyone else at TUHH
// as an avatar. The switch on top narrows it to your friends or your groups (#126); the app always
// opens on Everyone, so a filter can never hide friends unnoticed.
//
// Top to bottom (#300, the owner found it crowded): the switch, the answer and the radar on one
// teal panel (design "Sonar", the owner's pick on Dec 11), a warning if detection is paused, friend
// requests, plans (seen without scrolling), who's at uni, the campus card, and at most one prompt
// ("Turn on notifications", …) at the very end.
export default function Radar() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, scheme } = useTheme();
  const isFocused = useIsFocused();
  const s = useStrings(presenceStrings);
  const common = useStrings(commonStrings);
  const friendText = useStrings(friendStrings);
  const campusText = useStrings(campusStrings);
  const { groups } = useMyGroups();
  const { session } = useSession();
  const { tipsSeen } = useOnboarding();
  const { friends, outgoing, reload: reloadFriends } = useMyFriends();
  const userId = session?.user.id ?? null;
  // The campus number (#100): everyone at TUHH, not just friends. Loads with the radar below.
  const campus = useCampusCount();
  // Everyone at uni you don't know, as avatars (#122). Loads with the radar too.
  const strangers = useStrangersAtUni();
  // One line when some of your people are going to an event today (#217). Loads with the radar.
  const eventsToday = useFriendsGoingToday();
  // On the campus card too: today's moods (#283) and the early bird (#284).
  const mood = useCampusMood();
  const earlyBird = useEarlyBird();

  const [members, setMembers] = useState<RadarMember[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [filter, setFilter] = useState<RadarFilter>("everyone");
  // On Groups: one group, or null for all of them (owner, Dec 11).
  const [pickedGroupId, setPickedGroupId] = useState<number | null>(null);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  // The friend whose ping sheet is open (#26), or null.
  const [pingFriend, setPingFriend] = useState<{ id: string; name: string } | null>(null);
  // "In 20 min", "just arrived" and the 12 h rule depend on the time: refreshed every minute.
  const [now, setNow] = useState(() => new Date());
  // Only the newest request may update the screen (an older, slower one is thrown away).
  const latestRequest = useRef(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  // Where the Plans section starts in the scroll content, for the "New plan" tip.
  const plansY = useRef(0);
  // The status bar's clock sits on the teal panel: white, until the panel has scrolled away.
  const heroHeight = useRef(0);
  const [isPastHero, setIsPastHero] = useState(false);

  // "I'm here" floats next to the radar: you can send while your own row says at uni.
  // (Fresh within 12 hours and not hidden, like the database checks.)
  const meOnRadar = members.find((member) => member.id === userId);
  const floats = useCampusFloats(userId, meOnRadar !== undefined && getDisplayStatus(meOnRadar, now) === "at_uni");

  const hasNoFriends = members.length <= 1;
  // Plans belong to groups, so someone with only friends (#98) has no Plans section.
  const showsPlans = !hasNoFriends && groups.length > 0;
  // Which tips have their target on screen (#16): the Plans section only exists with friends.
  const tipTargets = new Set<TipId>(showsPlans ? ["you", "here", "plan"] : ["you", "here"]);
  const shownTip = currentTip(tipsSeen, tipTargets)?.id ?? null;
  const previousTip = useRef(shownTip);

  const groupIds = groups.map((group) => group.id);
  const groupKey = groupIds.join(",");
  // Changes when a friend is added or removed, here, on the Groups tab or by the other person (#98).
  // The ids, not the list: the friends provider hands over a new list on every reload.
  const friendKey = friends.map((friend) => friend.id).join(",");

  async function load() {
    const request = ++latestRequest.current;
    const [membersResult, plansResult] = await Promise.allSettled([
      // Your groups and your friends (#98); without a group, just you and your friends.
      fetchRadarMembers(groupIds, userId),
      fetchPlans(groupIds),
      campus.refresh(),
      floats.refresh(),
      mood.refresh(),
      earlyBird.refresh(),
      strangers.refresh(),
      eventsToday.refresh(),
    ]);
    if (request !== latestRequest.current) {
      return;
    }
    setNow(new Date());
    if (membersResult.status === "fulfilled") {
      setMembers(membersResult.value);
      setError(null);
      // Ghost mode may have been changed on another phone: the background tasks go by this flag.
      const me = membersResult.value.find((member) => member.id === userId);
      if (me !== undefined) {
        rememberGhostMode(me.status === "hidden");
      }
    } else {
      // The list we have stays, so a failed refresh doesn't wipe it.
      setError(strings(presenceStrings).loadFriendsError);
    }
    if (plansResult.status === "fulfilled") {
      setPlans(plansResult.value);
      setPlansError(null);
    } else {
      setPlansError(strings(presenceStrings).loadPlansError);
    }
  }

  // Again whenever you join or leave a group, or your friends change.
  useEffect(() => {
    setIsLoading(true);
    load().finally(() => setIsLoading(false));
  }, [groupKey, friendKey]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer);
  }, []);

  // The "New plan" tip sits with the plans, below the friends: after "Got it" on the tip before
  // it, scroll there so the next tip doesn't appear off screen. Waits a moment for the old tip
  // to disappear, which moves the plans up.
  useEffect(() => {
    const cameFromAnotherTip = previousTip.current !== null && previousTip.current !== "plan";
    previousTip.current = shownTip;
    if (shownTip !== "plan" || !cameFromAnotherTip) {
      return;
    }
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({ y: Math.max(0, plansY.current - 160), animated: true });
    }, 150);
    return () => clearTimeout(timer);
  }, [shownTip]);

  // Live updates: the subscription keeps the first function it gets, so it calls the latest
  // `load` through a ref (which knows the current groups).
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });
  useLivePresence(() => {
    loadRef.current();
  });

  async function handleRefresh() {
    setIsRefreshing(true);
    reloadFriends();
    await load();
    setIsRefreshing(false);
  }

  if (isLoading && members.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (error !== null && members.length === 0) {
    return (
      <View style={[styles.centered, { backgroundColor: colors.background }]}>
        <AppText variant="body" tone="muted" style={styles.centerText}>
          {error}
        </AppText>
        <Button title={common.retry} onPress={handleRefresh} loading={isRefreshing} />
      </View>
    );
  }

  const hasFriends = members.some((member) => member.isFriend);
  // A group you've left since picking it counts as all groups again.
  const groupId = filter === "groups" && groups.some((group) => group.id === pickedGroupId) ? pickedGroupId : null;
  const view = buildRadarView(members, filter, userId, now, groupId);
  const names = new Map(members.map((member) => [member.id, member.displayName]));

  // "🌅 Early bird: you!" or the name of one of your people; nothing for a stranger (the database
  // doesn't say who that is).
  const birdName = earlyBird.earlyBirdId === null ? undefined : names.get(earlyBird.earlyBirdId);
  const earlyBirdLine =
    earlyBird.earlyBirdId !== null && earlyBird.earlyBirdId === userId
      ? campusText.earlyBirdYou
      : birdName !== undefined
        ? campusText.earlyBird(birdName)
        : null;

  // People you don't know only ever show on Everyone (#122), as avatars after your friends.
  const strangersShown = filter === "everyone" ? strangers.avatars : [];
  const headline = filterHeadline(filter, view.here.length, strangersShown.length);
  const count = radarCount(filter, view.here.length, strangersShown.length);

  // Friends or Groups with nobody in them yet says how to change that (#126) instead of a list.
  // Ghost mode works both ways: hidden people can't see who of their friends and groups is at uni
  // (the database enforces it, this explains the empty list). Everyone still works, anonymously.
  const isGhost = view.me !== undefined && getDisplayStatus(view.me, now) === "hidden";
  const emptyFilter =
    isGhost && filter !== "everyone"
      ? { title: s.ghostHidesFriends, text: s.ghostHidesFriendsText, button: null }
      : filter === "friends" && !hasFriends
      ? { title: s.noFriendsYet, text: s.noFriendsYetText, button: friendText.addAFriend }
      : filter === "groups" && groups.length === 0
        ? { title: s.noGroupsYet, text: s.noGroupsYetText, button: s.joinOrStartGroup }
        : null;

  return (
    <>
      {/* Only while this tab shows and the panel is under the clock; dark mode is white anyway. */}
      {isFocused && scheme === "light" && !isPastHero && <StatusBar style="light" />}
      <ScrollView
        ref={scrollRef}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={styles.content}
        onScroll={(event) => {
          const isPast = event.nativeEvent.contentOffset.y > heroHeight.current - insets.top;
          if (isPast !== isPastHero) {
            setIsPastHero(isPast);
          }
        }}
        scrollEventThrottle={32}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.onHero}
            colors={[colors.primary]}
          />
        }
      >
        <RadarHero onLayout={(event) => (heroHeight.current = event.nativeEvent.layout.height)}>
          {/* What the radar shows: one row, at the top like most apps' switches (#300). */}
          <RadarFilters filter={filter} onChange={setFilter} />
          {/* Which group, on Groups: one small button, only when there's a choice. */}
          {filter === "groups" && groups.length >= 2 && (
            <GroupPicker groups={groups} groupId={groupId} onPick={setPickedGroupId} />
          )}

          {/* The answer in big, then you in the middle and friends at uni on the rings (#74). */}
          <RadarCircle
            me={view.me}
            friends={view.here}
            avatars={strangersShown}
            earlyBirdId={earlyBird.earlyBirdId}
            headline={headline}
            count={count}
            now={now}
            onPressMe={() => setIsStatusOpen(true)}
            corner={
              <ImHereCorner
                floats={floats.floats}
                avatar={floats.myAvatar}
                canSend={floats.canSend}
                blocked={floats.blocked}
                onTap={floats.tap}
              />
            }
            topCorner={floats.tapTotal !== null && floats.tapTotal > 0 ? <TapMeter total={floats.tapTotal} /> : undefined}
          />
        </RadarHero>
        <CoachTip id="you" visible={tipTargets} pointTo="center" />
        <CoachTip id="here" visible={tipTargets} />

        {/* Your status silently stopped updating: that comes before everything else. */}
        {!IS_WEB && <DetectionCard show="warning" />}

        {/* "Jonas wants to be friends", answered right here (#97). */}
        <FriendRequestCards />

        {error !== null && (
          <AppText variant="caption" tone="danger">
            {error}
          </AppText>
        )}

        {emptyFilter !== null && (
          <Card>
            <AppText variant="heading">{emptyFilter.title}</AppText>
            <AppText variant="caption" style={styles.cardText}>
              {emptyFilter.text}
            </AppText>
            {emptyFilter.button !== null && (
              <Button title={emptyFilter.button} style={styles.cardButton} onPress={() => router.navigate("/groups")} />
            )}
          </Card>
        )}

        {/* Right under the answer, "+ New plan" in its heading (#73): seen without scrolling (#300).
            Plans need someone to see them, and a group. */}
        {showsPlans && (
          <View onLayout={(event) => (plansY.current = event.nativeEvent.layout.y)}>
            <PlansSection
              plans={plans}
              groups={groups}
              now={now}
              myId={userId}
              names={names}
              error={plansError}
              onChanged={load}
              tip={<CoachTip id="plan" visible={tipTargets} pointTo="right" />}
            />
          </View>
        )}

        {/* An event your people are going to today (#217) is a plan of sorts: it sits with them. */}
        <FriendsGoingCard
          today={eventsToday.today}
          onOpen={() => {
            openCampusOn("events");
            router.navigate("/campus");
          }}
        />

        {emptyFilter === null && (!hasNoFriends || strangersShown.length > 0) && (
          <View>
            <SectionTitle title={s.atUniNow} />
            {/* One card for all, so the first friend fades in where "Nobody here yet" was (#66). */}
            <Card padded={false}>
              <AnimatedList>
                {view.here.length === 0 && strangersShown.length === 0 && (
                  <AnimatedListItem key="nobody" style={styles.nobody}>
                    <AppText variant="body" tone="muted">
                      {s.nobodyHereYet}
                    </AppText>
                  </AnimatedListItem>
                )}
                {view.here.map((member, index) => (
                  <AnimatedListItem key={member.id}>
                    {index > 0 && <Divider inset={74} />}
                    <FriendRow
                      member={member}
                      now={now}
                      onPing={() => setPingFriend({ id: member.id, name: member.displayName })}
                    />
                  </AnimatedListItem>
                ))}
                {/* Everyone else in one line: avatars and a number, never names (#122). */}
                {strangersShown.length > 0 && (
                  <AnimatedListItem key="strangers">
                    {view.here.length > 0 && <Divider inset={16} />}
                    <StrangersRow avatars={strangersShown} />
                  </AnimatedListItem>
                )}
              </AnimatedList>
            </Card>
          </View>
        )}

        {emptyFilter === null && hasNoFriends && (
          <Card>
            {/* Someone who only sent friend requests sees who they're waiting for (#97). */}
            <AppText variant="heading">
              {outgoing.length > 0
                ? s.waitingFor(namesList(outgoing.map((request) => request.displayName)))
                : strangersShown.length > 0
                  ? s.seeFriendsByName
                  : s.quietInHere}
            </AppText>
            <AppText variant="caption" style={styles.cardText}>
              {outgoing.length > 0 ? s.onceTheyAccept : s.inviteToSee}
            </AppText>
            <Button
              title={s.inviteFriends}
              style={styles.cardButton}
              onPress={() => (groups.length === 1 ? shareInvite(groups[0]) : router.navigate("/groups"))}
            />
          </Card>
        )}

        {/* Everyone at TUHH, the map and today's mood: after your own people. */}
        <View style={styles.campus}>
          <CampusCountCard
            count={campus.count}
            error={campus.error}
            onOpenMap={() => router.push("/campus-map")}
            mood={{ counts: mood.counts, error: mood.error, onPick: mood.pick }}
            earlyBirdLine={earlyBirdLine}
          />
        </View>

        {/* At most one prompt, in this order; the next one appears once it's answered (#300). */}
        <OneAtATime order={PROMPTS}>
          {IS_WEB ? <IphoneSetupCard /> : <DetectionCard show="invitation" />}
          {/* Now and then, for people who keep "Show my building" off (#202). */}
          {!IS_WEB && userId !== null && <BuildingPromptCard userId={userId} />}
          {/* Only with friends: until then there's nobody to hear from. Not on the web (no push). */}
          {!IS_WEB && !hasNoFriends && userId !== null && (
            <NotificationsCard userId={userId} plansWithoutYou={openPlansWithoutYou(plans, userId, now)} />
          )}
          {/* Once, when someone would see it (#321). */}
          {userId !== null && <PhotoPromptCard userId={userId} name={meOnRadar?.displayName ?? ""} hasPeople={!hasNoFriends} />}
          <FeedbackCard />
        </OneAtATime>
      </ScrollView>

      <PingSheet friend={pingFriend} onClose={() => setPingFriend(null)} />

      {isStatusOpen && userId !== null && view.me !== undefined && (
        <StatusSheet
          isOpen
          onClose={() => setIsStatusOpen(false)}
          userId={userId}
          me={view.me}
          now={now}
          onChanged={load}
        />
      )}
    </>
  );
}

// The radar's prompts, most important first: only the first that wants to show does (#300).
// Notifications before the building: missing pings matters more than a building name.
const PROMPTS = ["detection", "notifications", "photo", "building", "feedback"] as const;

const styles = StyleSheet.create({
  // No top padding: the radar's panel runs under the status bar and pads itself.
  content: { paddingHorizontal: 20, paddingBottom: 40, gap: 16 },
  // A little more room above the campus card: it's a new topic after your own people.
  campus: { marginTop: 8 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 16 },
  centerText: { textAlign: "center" },
  cardText: { marginTop: 4 },
  // Same as a padded Card, which this used to be.
  nobody: { padding: 16 },
  cardButton: { marginTop: 14 },
});
