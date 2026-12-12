// The updates reel for Saturday 12 Dec 2026 (Mark, 11 Dec: "een toffe reel maken met alle updates?
// first shot de blauwe stijl, misschien beginnen met dark mode en de rest van de verzoekjes: laten we
// mooi zien dat we in het open bouwen."). The title card on ink, then the app turning dark (a parent's
// wish), the chess end board and taking a move back (a parent's tip), the background of a colouring
// page and the new pictures (a parent's wish), and a look at the Boekenplank and Kwartet with ten sets. Each part opens behind a say card. Only what is live on production.
// Slower since 12 Dec 2026 (Mark on the 28 s version: "Opzet filmpje is goed, maar gaat allemaal iets te
// snel. het tempo ligt te hoog om het goed te volgen."): pace 'calm' (every card held by the reading
// rule, a pause before and after each tap), fewer cuts, longer looks at each result; 55 s.
// Then a little quicker (Mark, 12 Dec 2026, 09:00, on the 55 s one: "Dit is weer te langzaam als de vorige
// 28 was, probeer 35 seconden. Dan is het 25% i.p.v. gelijk 100%"): pace 'steady' (title card and card
// after 3 s, say cards 2-2.5 s, shorter pauses around a tap), the same shots with shorter looks; about 35 s.
// npm run reel -- updates-open
const home = "#screen-settings [data-go='home']";
// Kleurplaten's background and new pictures: in only when production has them (flags kleuren-achtergrond
// and kleuren-meer true; Mark's "ja, meenemen", 11 Dec 2026). The recorder refuses a scene whose games have no tile.
const KLEUREN = true;
export default {
  id: 'reel-updates-open',
  games: ['schaak', ...(KLEUREN ? ['kleuren'] : []), 'verhalen-wereld', 'kwartet'],
  maxSeconds: 40,
  pace: 'steady',
  intro: { tag: 'In het open', group: 'learning', title: 'Nieuw deze week', lead: 'Gebouwd met de tips van ouders en kinderen', dark: true, mark: true },
  outro: { title: 'We bouwen in het open', lead: 'Tips welkom via hallo@bazibo.nl' },
  steps: [
    { wait: 200 },
    // dark mode: Instellingen › Licht of donker › Donker (a parent's wish)
    { say: 'Licht of donker', kicker: 'Op verzoek van een ouder' },
    { tap: '#btn-settings' },
    { scroll: "[data-theme-choice='dark']" },
    { unsay: true, wait: 450 }, // Licht first, long enough to see
    { tap: "[data-theme-choice='dark']", wait: 1000 },
    // chess: the end board stays, and a move can be taken back after the end (a parent's tip)
    { say: 'Het bord blijft staan, en een zet kan terug', kicker: 'Tip van een ouder' },
    { tap: home },
    { open: 'schaak', fast: true },
    { tap: '.schaak-opt.mode-duo' },
    { tap: '#schaak-play', wait: 300 },
    { card: true },
    { unsay: true, wait: 200 },
    // a move is one gesture: the piece picked up (quick) and put down, then a pause
    { tap: "#schaak-board [data-sq='f2']", quick: true, wait: 250 },
    { tap: "#schaak-board [data-sq='f3']" },
    { tap: "#schaak-board [data-sq='e7']", quick: true, wait: 250 },
    { tap: "#schaak-board [data-sq='e5']" },
    { tap: "#schaak-board [data-sq='g2']", quick: true, wait: 250 },
    { tap: "#schaak-board [data-sq='g4']" },
    { tap: "#schaak-board [data-sq='d8']", quick: true, wait: 250 },
    { tap: "#schaak-board [data-sq='h4']", wait: 1200 },
    { tap: '#schaak-undo', wait: 900 },
    // Kleurplaten: colour the background too, and ten new pictures (a parent's mail)
    ...(KLEUREN ? [
      { say: 'De achtergrond inkleuren en tien nieuwe platen', kicker: 'Op verzoek van een ouder' },
      { tap: '#schaak-back' },
      { tap: "#screen-schaak-menu [data-go='home']" },
      { open: 'kleuren', fast: true },
      { tap: "#kleur-list [data-page='p:zon']", wait: 200 },
      { unsay: true, wait: 200 },
      { tap: "#kleur-palette .swatch[data-c='6']" },
      { tap: '#kleur-page', at: [0.06, 0.06], wait: 900 },
      { tap: '#kleur-back' },
      { scroll: "#kleur-list [data-page='p:walvis']", wait: 1000 },
    ] : []),
    // and more that is new: the Boekenplank (its books, as many as are live: three since the 01:07 promote
    // of 12 Dec 2026, Van over de wereld, Uit de Lage Landen and Esopet) and Kwartet with ten sets.
    // Tekenen's stamps were dropped for time on 12 Dec 2026 (Mark: rather fewer shots than rushed)
    { say: 'Nieuwe verhalen en Kwartet met tien sets', kicker: 'En verder nieuw' },
    ...(KLEUREN ? [{ tap: "#screen-kleuren-list [data-go='home']" }] : [{ tap: '#schaak-back' }, { tap: "#screen-schaak-menu [data-go='home']" }]),
    { scroll: '#tile-verhalen-wereld' },
    { unsay: true, wait: 1500 }, // the Boekenplank: its books, long enough to read their names
    { open: 'kwartet' },
    { tap: '.kwartet-opt.sets-10', wait: 1100 },
  ],
};
