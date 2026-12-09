# NFC sticker and download page

Friends tap the sticker with their phone, which opens the download page. From there they install
the app, create an account and enter the group code in the app's tutorial. The sticker only holds
the page's address: it never needs rewriting, and a lost sticker can't add anyone to a group.

```
sticker ──► https://ahmedk282005.github.io/uni-radar/   (site/index.html, GitHub Pages)
              ├─► "Download for Android" ──► releases/latest/download/uni-radar.apk
              └─► "Open Uni Radar for iPhone" ──► /uni-radar/app/ (web version + Shortcuts)
```

## Release a new Android version

```bash
npx eas-cli@latest build --platform android --profile production   # cloud build, ~15 min
# download the APK from the link EAS prints, then:
bash scripts/release-android.sh ~/Downloads/<build>.apk "Ghost mode, several groups, tutorial"
```

(The version number comes first and the exact steps are in the `release` skill; this is the short
version.) The newest release is what the page serves, at once, for every sticker. Friends install the
new APK over the old one (same signing key, kept by EAS), and stay signed in.

## Write the sticker

1. **Sticker:** any NTAG213, NTAG215 or NTAG216 (the address needs ~45 bytes; NTAG213 has 144).
   For a laptop, metal case or phone back with a metal plate, use an "on-metal" (anti-metal) sticker,
   otherwise phones can't read it.
2. **App:** "NFC Tools" (wakdev) from the Play Store, or any app that writes an NDEF URL record.
3. Write → Add a record → **URL / URI** → `https://ahmedk282005.github.io/uni-radar/` → OK →
   Write → hold the sticker to the back of the phone.
4. **Test it** with another phone, screen unlocked:
   - Android: NFC must be on (quick settings).
   - iPhone (XS or newer): reads it without an app; a banner appears at the top.
5. **Lock it (optional, can't be undone):** NFC Tools → Other → Lock tag. Otherwise anyone with an
   NFC app could overwrite it with another link. Since the address never changes, locking costs
   nothing. Only lock after the test in step 4.

Tip: print the same address as a QR code next to the sticker, for phones with NFC turned off.

## What strangers can do with it

Anyone who taps a sticker can download the app and create an account. Without a group code they
see nothing and nobody sees them, so this is fine for the test phase. Email confirmation with
custom SMTP has been on since Dec 4 (#5), so accounts need a real email address.
