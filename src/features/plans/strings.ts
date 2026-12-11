import { defineStrings } from "@/lib/i18n/strings";

// Plans (#13): "Coffee in 15 min?" for a group, and who is in.
export const planStrings = defineStrings({
  en: {
    plans: "Plans",
    noPlans: "No plans right now.",
    newPlan: "New plan",

    // Times
    now: "Now",
    startedAgo: (minutes: number) => `Started ${minutes} min ago`,
    inMinutes: (minutes: number) => `In ${minutes} min`,
    atTime: (time: string) => `At ${time}`,
    startOption: (minutes: number) => (minutes === 0 ? "Now" : minutes === 60 ? "In 1 hour" : `In ${minutes} min`),

    // Who asked and who is in: "Lena asked · Jonas and you are in"
    youAsked: "You asked",
    someoneAsked: (name: string) => `${name} asked`,
    someone: "Someone",
    you: "you",
    and: "and",
    areIn: (names: string, count: number, includesYou: boolean) =>
      `${names} ${count === 1 && !includesYou ? "is" : "are"} in`,

    // A plan's card
    callOffTitle: (title: string) => `Call off "${title}"?`,
    callOffMessage: "It disappears for everyone in the group.",
    callOff: "Call off",
    youreIn: "You're in ✓",
    imIn: "I'm in",
    notTodayChosen: "Not today ✓",
    notToday: "Not today",
    moreFor: (title: string) => `More for "${title}"`,

    // Sharing a plan with people who aren't on the app yet (#225)
    share: "Share",
    sharePlan: (title: string) => `Share "${title}"`,
    shareLine1: (title: string, time: string) => `${title} at ${time}, come along!`,
    shareLine2: (group: string, link: string) => `See the plan and join our group "${group}" on Campus Radar: ${link}`,
    shareLine3: (code: string) => `Invite code: ${code}`,
    // The join sheet when an opened invite link carries a plan
    planAtTime: (title: string, time: string) => `${title} at ${time}`,
    joinForPlan: "Join the group to see who's in and say if you're coming. Its members will see when you're at uni.",
    planOnRadar: "The plan is on your Radar.",
    showPlan: "Show plan",

    // New plan
    planSomething: "Plan something",
    planSubtitle: "Your group sees it and can say if they're in.",
    what: "What?",
    idea1: "Coffee",
    idea2: "Mensa",
    idea3: "Studying",
    idea4: "Lunch break",
    ownIdea: "Or type your own, e.g. Table tennis",
    whatsThePlan: "What's the plan?",
    when: "When?",
    whichGroup: "For which group?",
    postPlan: "Post plan",
    goneAfter: "Gone for everyone an hour after its time.",

    // Errors
    couldNotPost: "Couldn't post the plan.",
    loadError: "Couldn't load plans. Check your connection and try again.",
    mustBeToday: "A plan must be for today.",
    planOver: "This plan is over, or you're no longer in that group.",
    postError: "Couldn't post the plan. Check your connection and try again.",
    answerError: "Couldn't save your answer. Check your connection and try again.",
    deleteError: "Couldn't delete the plan. Check your connection and try again.",
  },
  de: {
    plans: "Pläne",
    noPlans: "Gerade keine Pläne.",
    newPlan: "Neuer Plan",

    now: "Jetzt",
    startedAgo: (minutes) => `Seit ${minutes} Min.`,
    inMinutes: (minutes) => `In ${minutes} Min.`,
    atTime: (time) => `Um ${time}`,
    startOption: (minutes) => (minutes === 0 ? "Jetzt" : minutes === 60 ? "In 1 Stunde" : `In ${minutes} Min.`),

    youAsked: "Du hast gefragt",
    someoneAsked: (name) => `${name} hat gefragt`,
    someone: "Jemand",
    you: "du",
    and: "und",
    // "Jonas ist dabei", "du bist dabei", "Jonas und du seid dabei", "Jonas und Mia sind dabei".
    areIn: (names, count, includesYou) =>
      `${names} ${count === 1 ? (includesYou ? "bist" : "ist") : includesYou ? "seid" : "sind"} dabei`,

    callOffTitle: (title) => `„${title}“ absagen?`,
    callOffMessage: "Der Plan verschwindet für alle in der Gruppe.",
    callOff: "Absagen",
    youreIn: "Du bist dabei ✓",
    imIn: "Bin dabei",
    notTodayChosen: "Heute nicht ✓",
    notToday: "Heute nicht",
    moreFor: (title) => `Mehr zu „${title}“`,

    share: "Teilen",
    sharePlan: (title) => `„${title}“ teilen`,
    shareLine1: (title, time) => `${title} um ${time}, komm mit!`,
    shareLine2: (group, link) => `Hier ist der Plan, und so kommst du in unsere Gruppe „${group}“ bei Campus Radar: ${link}`,
    shareLine3: (code) => `Einladungscode: ${code}`,
    planAtTime: (title, time) => `${title} um ${time}`,
    joinForPlan: "Tritt der Gruppe bei, um zu sehen, wer dabei ist, und zuzusagen. Ihre Mitglieder sehen, wann du an der Uni bist.",
    planOnRadar: "Der Plan ist auf deinem Radar.",
    showPlan: "Plan zeigen",

    planSomething: "Etwas planen",
    planSubtitle: "Deine Gruppe sieht es und kann sagen, ob sie dabei ist.",
    what: "Was?",
    idea1: "Kaffee",
    idea2: "Mensa",
    idea3: "Lernen",
    idea4: "Mittagspause",
    ownIdea: "Oder schreib selbst, z. B. Tischtennis",
    whatsThePlan: "Was ist der Plan?",
    when: "Wann?",
    whichGroup: "Für welche Gruppe?",
    postPlan: "Plan posten",
    goneAfter: "Verschwindet für alle eine Stunde nach der Uhrzeit.",

    couldNotPost: "Der Plan konnte nicht gepostet werden.",
    loadError: "Pläne konnten nicht geladen werden. Prüf deine Verbindung und versuch es noch mal.",
    mustBeToday: "Ein Plan muss für heute sein.",
    planOver: "Dieser Plan ist vorbei, oder du bist nicht mehr in der Gruppe.",
    postError: "Der Plan konnte nicht gepostet werden. Prüf deine Verbindung und versuch es noch mal.",
    answerError: "Deine Antwort konnte nicht gespeichert werden. Prüf deine Verbindung und versuch es noch mal.",
    deleteError: "Der Plan konnte nicht gelöscht werden. Prüf deine Verbindung und versuch es noch mal.",
  },
});
