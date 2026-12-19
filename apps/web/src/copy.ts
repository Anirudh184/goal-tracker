/**
 * Every string the owner can read lives here, so the kind-words test can scan it
 * (Constitution VII). The words streak, broken, failed, lost and missed are never used.
 * Later tasks add to this file.
 */
export const copy = {
  appName: 'Goal tracker',
  noPasswordSet: 'No password set',
  password: 'Password',
  signIn: 'Sign in',
  wrongPassword: "That password isn't right.",
  signInWait: (minutes: number) =>
    `Too many tries. Wait ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}, then try again.`,
  signInUnreachable: "Couldn't sign in. Check your connection and try again.",
  yes: 'Yes',
  no: 'No',
  signOut: 'Sign out',
  sendTestMessage: 'Send test message',
  nothingToAnswer: 'Nothing to answer today',
  wayBack: 'Two good days in a row move this up.',
  status: {
    on_track: 'On track',
    slipping: 'Slipping',
    off_track: 'Off track',
    new: 'New',
  },
  dots: {
    good: 'Good day',
    not_good: 'Not a good day',
    not_answered: 'Not answered',
    still_open: 'Still open',
    not_scheduled: 'Not scheduled',
  },
  warnings: {
    noPhone: 'No phone is connected yet. Follow the setup steps to connect one.',
    didNotArrive: "The last message didn't arrive. Send a test message to check.",
  },
  dayOf: (day: number, of: number) => `Day ${day} of ${of}`,
} as const;
