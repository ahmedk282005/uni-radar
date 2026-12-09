import { IS_WEB } from "@/lib/platform";

export type HowItWorksSection = { title: string; text: string };

// The "How Campus Radar works" page (Settings → About): everything the tips and the intro say, to
// read again later. Plain data so the wording is easy to find and change.
export const HOW_IT_WORKS: HowItWorksSection[] = [
  {
    title: "Who's at uni",
    text: "The radar shows who is at uni right now: on the rings around you, and listed below, latest arrival first. The chips under it go from wide to close: Everyone (everyone at TUHH), Friends, and My groups, which you can narrow down to one group. People who aren't there don't show up; the Groups tab shows who is in each group. A status that hasn't been refreshed for 12 hours counts as “Unknown” rather than at uni (for example when a phone died on campus).",
  },
  {
    title: "Everyone",
    text: "The radar opens on Everyone: who is at TUHH right now, not just your friends. People you know show with their name, everyone else as an animal avatar, never a name. The card under the radar counts them all, and its “Map” button shows how many are in each building (only people who share their building; nobody named). Ghost mode is never counted. Pick your avatar, or leave Everyone, in Settings → Privacy.",
  },
  {
    title: "Your status",
    text: IS_WEB
      ? "On iPhone, the Shortcuts app can set your status when you arrive and leave (Settings → Location). You can always tap your circle in the middle of the radar to change it by hand."
      : "With automatic detection on, your status changes when you arrive at and leave the TUHH campus, even with the app closed. You can always tap your circle in the middle of the radar to change it by hand.",
  },
  {
    title: "Notes",
    text: "While you're at uni, tap your circle on the radar to add a short note, like “library, 2nd floor”. It disappears when you leave campus and isn't shown the next day.",
  },
  {
    title: "Plans",
    text: "“New plan” (next to Plans on the radar) asks one group who's up for Mensa, coffee or studying, now or a bit later. Friends answer “I'm in” or “Not today”. A plan disappears an hour after its time.",
  },
  {
    title: "Mensa",
    text: "The Mensa tab shows today's menu at the Mensa Harburg with student prices, and the rest of the week one tap away. After 15:00 it opens on tomorrow. Tap “Allergens and labels” under a dish for the details, and check at the counter if you have an allergy.",
  },
  {
    title: "Groups and friends",
    text: "You only see people who share a group with you, or who are your friends. Share a group's invite code from the Groups tab; anyone in a group can rename it or make a new code. For someone outside your groups, tap “Add a friend” there and share your friend code: they get a request, and once they accept, you both see each other. Either of you can remove the other at any time.",
  },
  {
    title: "Privacy",
    text: IS_WEB
      ? "Your position never leaves your phone: it only works out “on campus or not”. There is no history. Ghost mode (Settings → Privacy) hides you from everyone and sends nothing while it's on."
      : "Your position never leaves your phone: it only works out “on campus or not” and, if you turn on “Show my building”, which campus building you're in (building outlines © OpenStreetMap contributors). There is no history. Ghost mode (Settings → Privacy) hides you from everyone and sends nothing while it's on.",
  },
];
