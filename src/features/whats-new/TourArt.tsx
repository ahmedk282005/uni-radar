import { StyleSheet, View } from "react-native";

import { Icon } from "@/components/Icon";
import { AppText } from "@/components/ui/AppText";
import { Avatar } from "@/components/ui/Avatar";
import { Barcode } from "@/components/ui/Barcode";
import { Card, Divider } from "@/components/ui/Card";
import { QrCode } from "@/components/ui/QrCode";
import { CampusMapPicture } from "@/features/campus-map/CampusMap";
import { CampusCountCard } from "@/features/campus/CampusCountCard";
import { EventRow } from "@/features/events/EventRow";
import type { CampusEvent, Going } from "@/features/events/events";
import { FriendsGoingCard } from "@/features/events/FriendsGoingCard";
import { EmojiAvatar } from "@/features/everyone/EmojiAvatar";
import { DOWNLOAD_PAGE_URL } from "@/features/groups/share-invite";
import { pointOnRing, radarSlots } from "@/features/presence/radar-layout";
import { Sweep } from "@/features/presence/RadarCircle";
import { LessonRow } from "@/features/timetable/LessonRow";
import type { Lesson } from "@/features/timetable/timetable";
import { summaryLine, tuneStrings } from "@/features/tune-messages/strings";
import { summarize, type TuneMessage } from "@/features/tune-messages/tune-feed";
import { TuneMessageRow } from "@/features/tune-messages/TuneMessageRow";
import { useStrings } from "@/lib/i18n/strings";
import { useReduceMotion } from "@/lib/reduce-motion";
import { darkColors } from "@/theme/colors";
import { useTheme } from "@/theme/ThemeProvider";

import { whatsNewStrings } from "./strings";
import type { TourArtKind } from "./tours";

// Made-up friends for the pictures, never real people. The ids only pick avatar colours (four
// different ones, see avatarColor).
const SAMPLE_FRIENDS = [
  { id: "tour-lena", name: "Lena" },
  { id: "tour-jonas", name: "Jonas" },
  { id: "tour-mia", name: "Mia" },
  { id: "tour-paul", name: "Paul" },
];

// Two friends and three people you don't know, as Everyone shows them (#122).
const SAMPLE_STRANGERS = ["🦊", "🐼", "🦉"];
// Made-up numbers for the campus map picture (#125).
const SAMPLE_BUILDINGS: ReadonlyMap<string, number> = new Map([
  ["I", 7],
  ["J", 4],
  ["K", 2],
]);

// A made-up event for the events picture (#217): today 18:00–20:00, seen at noon, with two
// made-up friends and four more people going.
const SAMPLE_NOW = new Date(2026, 11, 10, 12, 0);
const SAMPLE_EVENT: CampusEvent = {
  id: "tour-event",
  source: "asta",
  title: "Uni-Quiz",
  description: null,
  location: "Audimax 1",
  url: null,
  startsAt: new Date(2026, 11, 10, 18, 0),
  endsAt: new Date(2026, 11, 10, 20, 0),
  allDay: false,
};
const SAMPLE_GOING: Going = { me: false, names: ["Lena", "Jonas"], total: 6 };

// Two made-up courses for the timetable picture (#227), seen at 10:30 while the first one runs.
const SAMPLE_LESSON_NOW = new Date(2026, 11, 10, 10, 30);
const SAMPLE_LESSONS: Lesson[] = [
  {
    id: "tour-lecture",
    title: "Mathematik II",
    location: "Audimax 1",
    start: new Date(2026, 11, 10, 10, 0).getTime(),
    end: new Date(2026, 11, 10, 11, 30).getTime(),
    link: null,
  },
  {
    id: "tour-group",
    title: "Mathematik II – Gruppenübung",
    location: "H 0.16",
    start: new Date(2026, 11, 10, 12, 15).getTime(),
    end: new Date(2026, 11, 10, 13, 45).getTime(),
    link: null,
  },
];

// A made-up TUNE message for the TUNE picture (#333), in TUNE's own German wording, two minutes
// before SAMPLE_NOW. Never a real exam or examiner.
const SAMPLE_TUNE_MESSAGE: TuneMessage = {
  id: "tour-tune",
  title: "Für die Prüfung p0000 - Mathematik II, Klausur zu Semester Winter 2026/27 am 01.03.2027 liegt ein neuer Status vor.",
  link: null,
  at: new Date(2026, 11, 10, 11, 58).getTime(),
};

// The picture at the top of a "What's new" card: a small copy of the real thing in the app's
// colours (light and dark), so people recognise it on the radar afterwards. Decoration only:
// the card's text says the same for screen readers.
export function TourArt({ kind }: { kind: TourArtKind }) {
  return (
    <View style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {kind === "radar" && <RadarArt />}
      {kind === "plans" && <PlansArt />}
      {kind === "notification" && <NotificationArt />}
      {kind === "qr" && <QrArt />}
      {kind === "extras" && <Badge icon={{ ios: "sparkles", android: "auto_awesome" }} />}
      {kind === "mensa" && <Badge icon={{ ios: "fork.knife", android: "restaurant" }} />}
      {kind === "wallet" && <WalletArt />}
      {kind === "campus" && (
        // The real card with a made-up number.
        <View style={styles.column}>
          <CampusCountCard count={37} error={null} />
        </View>
      )}
      {kind === "friends" && <FriendsArt />}
      {kind === "everyone" && <RadarArt strangers={SAMPLE_STRANGERS} />}
      {kind === "map" && <CampusMapPicture width={280} height={RADAR} byBuilding={SAMPLE_BUILDINGS} />}
      {kind === "events" && <EventsArt />}
      {kind === "timetable" && <TimetableArt />}
      {kind === "tune" && <TuneArt />}
    </View>
  );
}

const RADAR = 220;
const OUTER = 92;
const MIDDLE = 62;
const FACE = 38;
const FACE_BORDER = 3;
const ME = 62;

// You in the middle, ringed in "at uni" mint, four friends on the rings, placed exactly like
// the real radar places them (radar-layout.ts), and the same turning sweep, on the same teal as
// the radar's panel ("Sonar", Dec 11). With `strangers`: two of the friends, then those avatars,
// like the radar on Everyone.
function RadarArt({ strangers = [] }: { strangers?: string[] }) {
  const s = useStrings(whatsNewStrings);
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const center = RADAR / 2;
  const radius = { outer: OUTER, middle: MIDDLE };
  const outerFace = FACE + FACE_BORDER * 2;
  const friends = strangers.length === 0 ? SAMPLE_FRIENDS : SAMPLE_FRIENDS.slice(0, 2);

  return (
    <View
      style={[
        styles.radarPanel,
        {
          backgroundColor: colors.hero,
          backgroundImage: `radial-gradient(circle ${OUTER + 20}px at 50% 50%, ${colors.heroGlow} 0%, ${colors.hero} 100%)`,
        },
      ]}
    >
      <Sweep center={center} radius={OUTER} isMoving={!reduceMotion} color={colors.onHero} />
      {(["outer", "middle"] as const).map((ring) => (
        <View
          key={ring}
          style={[
            styles.ring,
            {
              left: center - radius[ring],
              top: center - radius[ring],
              width: radius[ring] * 2,
              height: radius[ring] * 2,
              borderRadius: radius[ring],
              borderColor: colors.heroRing,
            },
          ]}
        />
      ))}
      {radarSlots(friends.length + strangers.length).map((slot) => {
        if (slot.kind !== "friend") {
          return null;
        }
        const friend = friends[slot.index] as (typeof friends)[number] | undefined;
        const point = pointOnRing(slot.angle, radius[slot.ring]);
        return (
          <View
            key={friend?.id ?? `stranger-${slot.index}`}
            style={[
              styles.face,
              {
                left: center + point.x - outerFace / 2,
                top: center + point.y - outerFace / 2,
                width: outerFace,
                height: outerFace,
                borderRadius: outerFace / 2,
                borderColor: colors.onHero,
              },
            ]}
          >
            {friend !== undefined ? (
              <Avatar userId={friend.id} name={friend.name} size={FACE} />
            ) : (
              <EmojiAvatar avatar={strangers[slot.index - friends.length]} size={FACE} />
            )}
          </View>
        );
      })}
      <View
        style={[
          styles.me,
          {
            left: center - ME / 2,
            top: center - ME / 2,
            width: ME,
            height: ME,
            borderRadius: ME / 2,
            borderColor: darkColors.here,
            backgroundColor: colors.onHero,
          },
        ]}
      >
        <AppText variant="caption" style={[styles.bold, { color: colors.hero }]}>
          {s.you}
        </AppText>
      </View>
    </View>
  );
}

// Your circle with a note next to it, then the Plans heading with "+ New plan" and one plan.
function PlansArt() {
  const s = useStrings(whatsNewStrings);
  const { colors } = useTheme();
  return (
    <View style={styles.column}>
      <View style={styles.noteRow}>
        <View style={[styles.smallMe, { borderColor: colors.here, backgroundColor: colors.accentSoft }]}>
          <AppText variant="caption" tone="primary" style={styles.bold}>
            {s.you}
          </AppText>
        </View>
        <View style={[styles.note, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <AppText variant="caption" tone="default">
            {s.noteExample}
          </AppText>
        </View>
      </View>
      <View style={styles.plansHeading}>
        <AppText variant="label" style={styles.flex}>
          {s.plans}
        </AppText>
        <View style={[styles.newPlan, { backgroundColor: colors.accentSoft }]}>
          <Icon name={{ ios: "plus", android: "add" }} size={16} color={colors.primary} />
          <AppText variant="caption" tone="primary" style={styles.bold}>
            {s.newPlan}
          </AppText>
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppText variant="heading">{s.planExample}</AppText>
        <AppText variant="caption">{s.planGroup}</AppText>
        <View style={styles.answers}>
          <View style={[styles.pill, { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            <AppText variant="caption" tone="onPrimary" style={styles.bold}>
              {s.imIn}
            </AppText>
          </View>
          <View style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AppText variant="caption" tone="default" style={styles.bold}>
              {s.notToday}
            </AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

// A plan notification as the phone shows it, with its answer buttons. Only one, so the
// "Turn on notifications" button below still fits on a small phone.
function NotificationArt() {
  const s = useStrings(whatsNewStrings);
  return (
    <View style={styles.column}>
      <NotificationMock title={s.notificationTitle} text={s.notificationText} actions={[s.imIn, s.notToday]} />
    </View>
  );
}

function NotificationMock({ title, text, actions = [] }: { title: string; text: string; actions?: string[] }) {
  const s = useStrings(whatsNewStrings);
  const { colors } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.notificationTop}>
        <View style={[styles.appIcon, { backgroundColor: colors.primary }]}>
          <Icon name={{ ios: "dot.radiowaves.left.and.right", android: "radar" }} size={12} color={colors.onPrimary} />
        </View>
        <AppText variant="caption">{s.appNow}</AppText>
      </View>
      <AppText variant="bodyStrong">{title}</AppText>
      <AppText variant="caption">{text}</AppText>
      {actions.length > 0 && (
        <View style={styles.notificationActions}>
          {actions.map((action) => (
            <AppText key={action} variant="caption" tone="primary" style={styles.bold}>
              {action}
            </AppText>
          ))}
        </View>
      )}
    </View>
  );
}

// A QR code like the one on a group's page. It holds the download page, not an invite:
// scanning the picture must never put anyone into a group.
function QrArt() {
  const s = useStrings(whatsNewStrings);
  const { colors } = useTheme();
  return (
    <View style={[styles.qrCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <QrCode value={DOWNLOAD_PAGE_URL} size={150} accessibilityLabel="" />
      <AppText variant="caption" tone="default" style={styles.bold}>
        {s.joinExample}
      </AppText>
    </View>
  );
}

// A library card like the one on the Wallet tab, with a made-up number: a real card's barcode
// must never be in a picture.
function WalletArt() {
  const s = useStrings(whatsNewStrings);
  const { colors } = useTheme();
  return (
    <View style={[styles.qrCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.barcodeBox, { backgroundColor: colors.qrLight }]}>
        <Barcode format="code128" value="TUB 0000 0000" maxWidth={240} height={64} accessibilityLabel="" />
      </View>
      <AppText variant="caption" tone="default" style={styles.bold}>
        {s.libraryCard}
      </AppText>
    </View>
  );
}

// A friend request card like the one on the Groups tab and the radar (#97).
function FriendsArt() {
  const s = useStrings(whatsNewStrings);
  const { colors } = useTheme();
  const jonas = SAMPLE_FRIENDS[1];
  return (
    <View style={styles.column}>
      <View style={[styles.card, { backgroundColor: colors.accentSoft, borderColor: colors.border }]}>
        <View style={styles.requestTop}>
          <Avatar userId={jonas.id} name={jonas.name} size={40} />
          <View style={styles.flex}>
            <AppText variant="bodyStrong">{jonas.name}</AppText>
            <AppText variant="caption" tone="default">
              {s.wantsToBeFriends}
            </AppText>
          </View>
        </View>
        <View style={styles.answers}>
          <View style={[styles.pill, { backgroundColor: colors.primary, borderColor: colors.primary }]}>
            <AppText variant="caption" tone="onPrimary" style={styles.bold}>
              {s.accept}
            </AppText>
          </View>
          <View style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <AppText variant="caption" tone="default" style={styles.bold}>
              {s.notNow}
            </AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

// The radar's events line above an event as Campus → Events shows it: the real components with
// the made-up event. Not tappable here.
function EventsArt() {
  const today = { events: [SAMPLE_EVENT], going: new Map([[SAMPLE_EVENT.id, SAMPLE_GOING]]), checkedAt: SAMPLE_NOW };
  return (
    <View style={styles.column} pointerEvents="none">
      <FriendsGoingCard today={today} onOpen={() => {}} />
      <EventRow event={SAMPLE_EVENT} going={SAMPLE_GOING} now={SAMPLE_NOW} onOpen={() => {}} onToggleGoing={() => {}} />
    </View>
  );
}

// Two courses as the Wallet tab shows them: the real rows with made-up courses. Not tappable here.
function TimetableArt() {
  return (
    <View style={styles.column} pointerEvents="none">
      <Card padded={false}>
        {SAMPLE_LESSONS.map((lesson, index) => (
          <View key={lesson.id}>
            {index > 0 && <Divider />}
            <LessonRow lesson={lesson} now={SAMPLE_LESSON_NOW} />
          </View>
        ))}
      </Card>
    </View>
  );
}

// A TUNE message as the phone's notification and as the Wallet's list shows it: the real row
// with a made-up exam. Not tappable here.
function TuneArt() {
  const tune = useStrings(tuneStrings);
  return (
    <View style={styles.column} pointerEvents="none">
      <NotificationMock title={tune.noticeTitle} text={summaryLine(summarize(SAMPLE_TUNE_MESSAGE.title), tune)} />
      <Card padded={false}>
        <TuneMessageRow row={{ message: SAMPLE_TUNE_MESSAGE, count: 1 }} now={SAMPLE_NOW} />
      </Card>
    </View>
  );
}

function Badge({ icon, size = 112 }: { icon: Parameters<typeof Icon>[0]["name"]; size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.accentSoft }]}
    >
      <Icon name={icon} color={colors.primary} size={Math.round(size * 0.5)} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center", alignSelf: "stretch", marginBottom: 8 },
  ring: { position: "absolute", borderWidth: 1.5 },
  radarPanel: { width: RADAR, height: RADAR, borderRadius: 32 },
  face: { position: "absolute", borderWidth: FACE_BORDER, alignItems: "center", justifyContent: "center" },
  me: { position: "absolute", borderWidth: 4, alignItems: "center", justifyContent: "center" },
  bold: { fontWeight: "700" },
  flex: { flex: 1 },
  column: { width: "100%", maxWidth: 300, gap: 10 },
  noteRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4 },
  smallMe: { width: 44, height: 44, borderRadius: 22, borderWidth: 3, alignItems: "center", justifyContent: "center" },
  note: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderTopLeftRadius: 4,
    borderWidth: StyleSheet.hairlineWidth,
  },
  plansHeading: { flexDirection: "row", alignItems: "center", paddingLeft: 4 },
  newPlan: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingLeft: 8,
    paddingRight: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  card: { borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 2 },
  answers: { flexDirection: "row", gap: 8, marginTop: 10 },
  pill: { flex: 1, minHeight: 34, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  notificationTop: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  appIcon: { width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  notificationActions: { flexDirection: "row", gap: 24, marginTop: 8 },
  qrCard: { borderRadius: 24, borderWidth: StyleSheet.hairlineWidth, padding: 14, alignItems: "center", gap: 8 },
  barcodeBox: { borderRadius: 12, paddingVertical: 10 },
  badge: { alignItems: "center", justifyContent: "center" },
  requestTop: { flexDirection: "row", alignItems: "center", gap: 12 },
});
