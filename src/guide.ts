// Sources read 2026-12-07: NCSC "Recovering a hacked account", Apple 102560, Microsoft "How to recover a hacked or compromised Microsoft account".
export type Step = { do: string; why: string };
export type Typed = "password" | "card" | "code" | "seed";
export const TYPED: { id: Typed; label: string }[] = [
  { id: "password", label: "A password" }, { id: "card", label: "Card details" }, { id: "code", label: "A login code" }, { id: "seed", label: "Wallet recovery words" },
];
export const STEPS: Record<Typed, Step[]> = {
  password: [
    { do: "Open the real site and change that password.", why: "Type the address yourself or use the app. Don't use a link from the message that brought you here. If you're locked out already, use the recovery pages below." },
    { do: "Change it everywhere else you used it.", why: "Thieves try the same password on other sites. Do your email first: it can reset all the others." },
    { do: "Check your email for forwarding rules you didn't make.", why: "A common trick sends the thief a copy of everything, including reset links." },
    { do: "Sign out every device.", why: "A new password doesn't always throw out someone who's already in. Look for “where you're signed in” in security settings." },
    { do: "Turn on two-step sign-in, or a passkey.", why: "A passkey only works on the real site, so a fake can't collect it." },
    { do: "Warn people who might get messages from you.", why: "Stolen accounts are used to fool friends next." },
  ],
  card: [
    { do: "Call the number on the back of your card.", why: "Ask them to block it and send a new one. Many banks also let you freeze it in their app right now." },
    { do: "Look through recent payments.", why: "Small test payments often come first. Tell the bank about any you don't know." },
    { do: "Don't approve anything in your banking app you didn't start.", why: "Thieves may try to add your card to their phone, and need you to approve it." },
    { do: "Expect a call that claims to be your bank.", why: "Hang up and ring the number on your card. A bank won't ask for your full PIN or a code." },
  ],
  code: [
    { do: "Open the real app and sign out every other device.", why: "A code lets someone in straight away, so this can't wait." },
    { do: "Change the password, then check the recovery email and phone number.", why: "The first thing a thief changes is how you'd get back in." },
    { do: "If it was a bank code, call the bank now.", why: "Use the number on your card." },
    { do: "Don't share another code, whoever asks.", why: "“We sent it by mistake” is the usual story." },
  ],
  seed: [
    { do: "Make a new wallet on a device you trust and move what's left to it.", why: "Those words are the wallet. They can't be changed or taken back." },
    { do: "Treat the old wallet as gone for good.", why: "Don't send anything to it again." },
    { do: "Ignore anyone who offers to recover it.", why: "Recovery services that contact you are usually the second scam." },
  ],
};
export const PAGES: { who: string; url: string }[] = [
  { who: "Instagram", url: "https://www.instagram.com/hacked/" }, { who: "Facebook", url: "https://www.facebook.com/hacked" },
  { who: "Google", url: "https://support.google.com/accounts/answer/6294825" }, { who: "Apple", url: "https://support.apple.com/102560" },
  { who: "Microsoft", url: "https://support.microsoft.com/account-billing/how-to-recover-a-hacked-or-compromised-microsoft-account-24ca907d-bcdf-a44b-4656-47f0cd89c245" },
  { who: "Anything else", url: "https://www.ncsc.gov.uk/guidance/recovering-a-hacked-account" },
];
