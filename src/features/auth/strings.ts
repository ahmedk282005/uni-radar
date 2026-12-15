import { defineStrings } from "@/lib/i18n/strings";

// Sign-in, sign-up, confirming the email and resetting the password.
export const authStrings = defineStrings({
  en: {
    // Sign-in screen
    createYourAccount: "Create your account",
    welcomeBack: "Welcome back",
    tagline: "See which of your friends are at TUHH right now.",
    yourName: "Your name",
    yourNamePlaceholder: "Shown to your friends, e.g. Lena",
    password: "Password",
    passwordPlaceholderNew: (min: number) => `At least ${min} characters`,
    passwordPlaceholder: "Your password",
    forgotPassword: "Forgot password?",
    createAccount: "Create account",
    signIn: "Sign in",
    switchToSignIn: "Already have an account? Sign in",
    switchToSignUp: "No account yet? Create one",
    privacyPolicy: "Privacy policy",
    showPassword: "Show password",
    hidePassword: "Hide password",

    // Typing checks
    enterEmail: "Please enter your email.",
    notAnEmail: "That doesn't look like an email address.",
    passwordTooShort: (min: number) => `Password must be at least ${min} characters.`,
    enterPassword: "Please enter your password.",
    enterName: "Please enter a name your friends will recognise.",
    nameTooLong: (max: number) => `Name can be at most ${max} characters.`,
    passwordPwned:
      "This password has shown up in a data leak on another website, so it's easy to guess. Please choose a different one.",

    // Errors from the server
    wrongCredentials: "Wrong email or password.",
    accountExists: "An account with this email already exists. Try signing in instead.",
    weakPassword: "That password is too weak. Try a longer one.",
    emailNotAccepted: "That email address isn't accepted. Please use a different one.",
    tooManyAttempts: "Too many attempts. Please wait a minute and try again.",
    tooManyEmails: "Too many emails sent. Please wait a few minutes and try again.",
    samePassword: "That's your current password. Choose a new one.",
    linkExpired: "This link has expired or was already used. Ask for a new one.",
    confirmFirst: "Please confirm your email first: open the link we sent you.",
    signupDisabled: "Creating new accounts is currently turned off.",
    couldNotCheckSignIn: "Couldn't check the sign-in (offline?)",

    // Check your inbox
    confirmYourEmail: "Confirm your email",
    notConfirmedYet: "Your account isn't confirmed yet. ",
    sentLinkTo: (email: string) => `We sent a link to ${email}.`,
    sentLink: "We sent you a link by email.",
    openOnThisPhone: " Open it on this phone: it brings you straight back into Campus Radar, signed in.",
    checkSpam: "Nothing after a few minutes? Check your spam folder too.",
    sentNewest: "Sent. The newest link is the one that works.",
    sendAgainIn: (seconds: number) => `Send again (in ${seconds} s)`,
    sendAgain: "Send again",

    // Forgot password
    forgotYourPassword: "Forgot your password?",
    checkYourEmail: "Check your email",
    forgotIntro: "Enter your email and we'll send you a link to choose a new password.",
    sendLink: "Send link",
    resetSent: (email: string) =>
      `If there's an account for ${email}, an email with a link is on its way. Open it on this phone: the link brings you back here to choose a new password.`,
    resetCheckSpam: "Nothing after a few minutes? Check your spam folder, or try again.",

    // Reset password
    checkingLink: "Checking your link…",
    passwordChanged: "Password changed",
    passwordChangedText: "You're signed in with your new password.",
    linkNotWorking: "Link not working",
    chooseNewPassword: "Choose a new password",
    newPassword: "New password",
    saveNewPassword: "Save new password",
    resetLinkExpired:
      "This link has expired or was already used. Ask for a new one on the sign-in screen (Forgot password?).",
    resetLinkBroken: "This link didn't work. Ask for a new one on the sign-in screen (Forgot password?).",
    linkDidNotWork: "This link didn't work.",

    // Confirm email
    emailConfirmed: "Email confirmed",
    emailConfirmedText: "Welcome to Campus Radar! You're signed in.",
    letsGo: "Let's go",
    confirmingEmail: "Confirming your email…",
    goToSignIn: "Go to sign in",
    confirmLinkExpired:
      "This link has expired or was already used. If you already confirmed, just sign in. Otherwise sign in to get a new link.",
    confirmLinkBroken: "This link didn't work. Sign in to get a new confirmation link.",
    confirmedOnOtherPhone: "Your email is confirmed. Sign in with your email and password.",
    resetLinkOtherPhone:
      "For your safety, this link only works on the phone where you asked for it. Ask for a new one there (Forgot password?).",
  },
  de: {
    createYourAccount: "Erstell dein Konto",
    welcomeBack: "Willkommen zurück",
    tagline: "Sieh, wer von deinen Leuten gerade an der TUHH ist.",
    yourName: "Dein Name",
    yourNamePlaceholder: "Sehen deine Freunde, z. B. Lena",
    password: "Passwort",
    passwordPlaceholderNew: (min) => `Mindestens ${min} Zeichen`,
    passwordPlaceholder: "Dein Passwort",
    forgotPassword: "Passwort vergessen?",
    createAccount: "Konto erstellen",
    signIn: "Anmelden",
    switchToSignIn: "Schon ein Konto? Anmelden",
    switchToSignUp: "Noch kein Konto? Jetzt erstellen",
    privacyPolicy: "Datenschutzerklärung",
    showPassword: "Passwort anzeigen",
    hidePassword: "Passwort verbergen",

    enterEmail: "Bitte gib deine E-Mail-Adresse ein.",
    notAnEmail: "Das sieht nicht nach einer E-Mail-Adresse aus.",
    passwordTooShort: (min) => `Das Passwort braucht mindestens ${min} Zeichen.`,
    enterPassword: "Bitte gib dein Passwort ein.",
    enterName: "Bitte gib einen Namen ein, den deine Freunde erkennen.",
    nameTooLong: (max) => `Der Name darf höchstens ${max} Zeichen haben.`,
    passwordPwned:
      "Dieses Passwort ist schon bei einem Datenleck auf einer anderen Website aufgetaucht und daher leicht zu erraten. Bitte wähl ein anderes.",

    wrongCredentials: "E-Mail oder Passwort falsch.",
    accountExists: "Mit dieser E-Mail gibt es schon ein Konto. Melde dich stattdessen an.",
    weakPassword: "Dieses Passwort ist zu schwach. Versuch ein längeres.",
    emailNotAccepted: "Diese E-Mail-Adresse wird nicht angenommen. Bitte nimm eine andere.",
    tooManyAttempts: "Zu viele Versuche. Warte bitte eine Minute und versuch es dann noch mal.",
    tooManyEmails: "Zu viele E-Mails verschickt. Warte bitte ein paar Minuten und versuch es dann noch mal.",
    samePassword: "Das ist dein aktuelles Passwort. Wähl ein neues.",
    linkExpired: "Dieser Link ist abgelaufen oder wurde schon benutzt. Fordere einen neuen an.",
    confirmFirst: "Bitte bestätige zuerst deine E-Mail-Adresse: Öffne den Link, den wir dir geschickt haben.",
    signupDisabled: "Neue Konten können gerade nicht erstellt werden.",
    couldNotCheckSignIn: "Die Anmeldung konnte nicht geprüft werden (offline?)",

    confirmYourEmail: "Bestätige deine E-Mail",
    notConfirmedYet: "Dein Konto ist noch nicht bestätigt. ",
    sentLinkTo: (email) => `Wir haben einen Link an ${email} geschickt.`,
    sentLink: "Wir haben dir einen Link per E-Mail geschickt.",
    openOnThisPhone: " Öffne ihn auf diesem Handy: Er bringt dich direkt angemeldet zurück in Campus Radar.",
    checkSpam: "Nach ein paar Minuten nichts da? Schau auch im Spam-Ordner nach.",
    sentNewest: "Gesendet. Nur der neueste Link funktioniert.",
    sendAgainIn: (seconds) => `Erneut senden (in ${seconds} s)`,
    sendAgain: "Erneut senden",

    forgotYourPassword: "Passwort vergessen?",
    checkYourEmail: "Schau in deine E-Mails",
    forgotIntro: "Gib deine E-Mail-Adresse ein und wir schicken dir einen Link für ein neues Passwort.",
    sendLink: "Link senden",
    resetSent: (email) =>
      `Falls es ein Konto für ${email} gibt, ist eine E-Mail mit einem Link unterwegs. Öffne ihn auf diesem Handy: Der Link bringt dich hierher zurück, um ein neues Passwort zu wählen.`,
    resetCheckSpam: "Nach ein paar Minuten nichts da? Schau im Spam-Ordner nach oder versuch es noch mal.",

    checkingLink: "Link wird geprüft …",
    passwordChanged: "Passwort geändert",
    passwordChangedText: "Du bist mit deinem neuen Passwort angemeldet.",
    linkNotWorking: "Link funktioniert nicht",
    chooseNewPassword: "Wähl ein neues Passwort",
    newPassword: "Neues Passwort",
    saveNewPassword: "Neues Passwort speichern",
    resetLinkExpired:
      "Dieser Link ist abgelaufen oder wurde schon benutzt. Fordere auf dem Anmeldebildschirm einen neuen an (Passwort vergessen?).",
    resetLinkBroken:
      "Dieser Link hat nicht funktioniert. Fordere auf dem Anmeldebildschirm einen neuen an (Passwort vergessen?).",
    linkDidNotWork: "Dieser Link hat nicht funktioniert.",

    emailConfirmed: "E-Mail bestätigt",
    emailConfirmedText: "Willkommen bei Campus Radar! Du bist angemeldet.",
    letsGo: "Los geht's",
    confirmingEmail: "E-Mail wird bestätigt …",
    goToSignIn: "Zur Anmeldung",
    confirmLinkExpired:
      "Dieser Link ist abgelaufen oder wurde schon benutzt. Wenn du schon bestätigt hast, melde dich einfach an. Sonst melde dich an, um einen neuen Link zu bekommen.",
    confirmLinkBroken: "Dieser Link hat nicht funktioniert. Melde dich an, um einen neuen Bestätigungslink zu bekommen.",
    confirmedOnOtherPhone: "Deine E-Mail ist bestätigt. Melde dich mit deiner E-Mail und deinem Passwort an.",
    resetLinkOtherPhone:
      "Zu deiner Sicherheit funktioniert dieser Link nur auf dem Handy, auf dem du ihn angefordert hast. Fordere dort einen neuen an (Passwort vergessen?).",
  },
});
