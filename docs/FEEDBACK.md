# Feedback log

Feedback from testers, so nothing gets lost. Each item: what happened, likely cause, idea.
Nothing here is being built until it's picked; move done items to the bottom with the date.

## Open

### Priority 1: feedback button for beta testers (2026-12-04)

A clearly visible button for friends using the app now, saying something like: "Uni Radar is in
beta. Any and all feedback or features you'd like are greatly appreciated."
- Where: visible without searching (e.g. on the radar and in Settings), not on the download page.
- Open questions before building: where the feedback goes (email, WhatsApp/Telegram chat,
  a form, or saved in the app's own database); whether it should say who sent it or can be
  anonymous; whether the radar card can be dismissed.

### Tasks

- **PayPal donations:** add a way to donate via PayPal (link in Settings / About).
  - Needs: the PayPal.me link (it ends up in the public repo and app; fine for a PayPal.me
    link, never other account details).
  - Check before the iOS app: Apple doesn't allow donation links in apps unless the developer
    is a registered nonprofit, so the iPhone *app* may need to leave it out (the web version
    and Android APK are fine).

### From the first friends test (2026-12-04)

**General lesson: nobody reads the download page.** People download and start. Everything they
need to know has to be in the app itself, at the moment they need it. Watch how friends use it
without explanations and adapt the app to that.

1. **Sign-up fields are unreadable on Android.** The name, email and password fields show no
   visible title: white field, invisible hint text.
   - Likely cause: the APK on the download page (release `android-v1.0.0-20261204-0231`) was
     built *before* the redesign. New installs start with the old screens; the over-the-air
     update only applies on the second start. The old fields are white and set no hint-text
     colour, so on a phone in dark mode the hint comes out pale and disappears on white.
   - Ideas: (a) build and release a new APK so new installs start with the redesign;
     (b) give every field a visible label *above* it, not only hint text inside it (the hint
     disappears once you type).

2. **iPhone automatic status: use "Mensa Harburg" as the place to search**, instead of
   "Am Schwarzenberg-Campus 1" (`CAMPUS_ADDRESS` in `src/app/iphone-setup.tsx`).
   - Check: the exact search term that finds it in Apple Maps, and that the circle still
     covers the campus.

3. **Some iPhone users don't have the Shortcuts app.** In the setup steps, make "Shortcuts app"
   a link that opens the app if it's installed, or the App Store page to download it if not.

4. **Making a plan is hard to find.** "Something else…" is hidden at the end of a sideways
   scrolling row, and the whole plans section sits below the fold, so people never get to
   posting a plan.
   - Ideas: one clearly visible "Plan something" button near the top of the radar; the quick
     ideas inside the sheet instead of on the radar.

5. **The UI is not intuitive overall.** Find out where exactly people get stuck (watch a friend
   use it for the first time, no explanations) before redesigning further. Related: the
   coach-mark tutorial (milestone 6c).

6. **README screenshots** still show the old design. Take new ones with fake local users
   (local Supabase + web build, as in the 6b check), in light and dark mode.

## Done

(nothing yet)
