// Bazibo in five languages (Mark's mail of 17 Dec 2026: a short video in which one game switches through the five
// languages): Klok kijken's "Hoe laat is het?" with the same clock, asked in Dutch, English, German, French and
// Spanish. Each language comes behind a say card, under which the language is picked as Settings › Taal picks it
// (the `lang` step); the round stays open and klok.js draws it again in that language (onLangChange). The last one is
// answered (las cinco y cuarto). Only what is live on production (taal-de, taal-fr, taal-es true). Pace 'steady'.
// npm run reel -- klok-talen
const LANGS = [
  ['en', 'English'],
  ['de', 'Deutsch'],
  ['fr', 'Français'],
  ['es', 'Español'],
];
const KICKER = 'Dezelfde klok';
const LOOK = 2100; // ms to read the question and the four answers in each language
export default {
  id: 'reel-klok-talen',
  games: ['klok'],
  maxSeconds: 40,
  pace: 'steady',
  intro: { tag: 'Vijf talen', group: 'learning', title: 'Klok kijken in vijf talen', lead: 'Nederlands, English, Deutsch, Français, Español' },
  outro: { title: 'Speel gratis op bazibo.nl', lead: 'De taal kies je bij Instellingen' },
  steps: [
    { say: 'Nederlands', kicker: KICKER },
    { open: 'klok', fast: true },
    { tap: "#klok-menu [data-mode='read']" },
    { tap: "#klok-menu [data-round='read-t3-1']", wait: 300 },
    { card: true, wait: 250 },
    { unsay: true, wait: LOOK },
    ...LANGS.flatMap(([lang, name]) => [{ say: name, kicker: KICKER }, { lang, wait: 200 }, { unsay: true, wait: LOOK }]),
    // and answered, in Spanish: the round's first clock is 5:15 (read-t3-1 is seeded by its id, klok.js startRound)
    { tap: ".klok-options button:has-text('cinco y cuarto')", wait: 1500 },
  ],
};
