// TUHH's own systems, one tap away (#228). They open in the phone's browser, where students are
// already signed in, so Campus Radar never sees a TUHH password. Kept together here so another
// university's version only swaps this file (the university profile, #161).

export type UniLinkId = "studip" | "tune" | "sogo";

export type UniLink = { id: UniLinkId; name: string; url: string };

// Stud.IP (e-learning.tuhh.de) has the course pages with their files. "My courses" is a real
// page there (checked Dec 9: unknown pages say "No route matches", this one asks to sign in
// first), and Stud.IP's sign-in page brings people back to it afterwards.
export const STUD_IP_URL = "https://e-learning.tuhh.de/";
export const STUD_IP_MY_COURSES_URL = `${STUD_IP_URL}dispatch.php/my_courses`;

// TUNE is TUHH's campus management (HISinOne): timetable, exam sign-up, grades.
export const TUNE_URL = "https://tune.tuhh.de/";

// SOGo is TUHH's webmail and calendar for everyone's @tuhh.de mailbox (#292). This is the address
// the computer centre (RZT) gives on its e-mail page; it leads to the SOGo sign-in page.
export const SOGO_URL = "https://sogo.tuhh.de/";

export const UNI_LINKS: readonly UniLink[] = [
  { id: "studip", name: "Stud.IP", url: STUD_IP_MY_COURSES_URL },
  { id: "tune", name: "TUNE", url: TUNE_URL },
  { id: "sogo", name: "SOGo", url: SOGO_URL },
];
