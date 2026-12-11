// The updates reel for Saturday 12 Dec 2026 (Mark, 11 Dec: "een toffe reel maken met alle updates?
// first shot de blauwe stijl, misschien beginnen met dark mode en de rest van de verzoekjes: laten we
// mooi zien dat we in het open bouwen."). The title card on ink, then the app turning dark (a parent's
// wish), the chess end board and taking a move back (a parent's tip), and a quick look at the
// Boekenplank, Kwartet with ten sets and Tekenen's new stamps. Each part opens behind a say card.
// Only what is live on production. npm run reel -- updates-open
const home = "#screen-settings [data-go='home']";
// Kleurplaten's background and new pictures: in only when production has them (flags kleuren-achtergrond
// and kleuren-meer true; Mark's "ja, meenemen", 11 Dec 2026). The recorder refuses a scene whose games have no tile.
const KLEUREN = true;
export default {
  id: 'reel-updates-open',
  games: ['schaak', ...(KLEUREN ? ['kleuren'] : []), 'verhalen-wereld', 'kwartet', 'tekenen'],
  maxSeconds: 35,
  intro: { tag: 'In het open', group: 'learning', title: 'Nieuw deze week', lead: 'Gebouwd met de tips van ouders en kinderen', dark: true, mark: true },
  outro: { title: 'We bouwen in het open', lead: 'Tips welkom via hallo@bazibo.nl' },
  steps: [
    { wait: 200 },
    // dark mode: Instellingen › Licht of donker › Donker (a parent's wish)
    { say: 'Licht of donker', kicker: 'Op verzoek van een ouder', wait: 400 },
    { tap: '#btn-settings' },
    { scroll: "[data-theme-choice='dark']" },
    { unsay: true },
    { tap: "[data-theme-choice='dark']", wait: 1300 },
    // chess: the end board stays, and a move can be taken back after the end (a parent's tip)
    { say: 'Het bord blijft staan, en een zet kan terug', kicker: 'Tip van een ouder' },
    { tap: home },
    { open: 'schaak', fast: true },
    { tap: '.schaak-opt.mode-duo' },
    { tap: '#schaak-play', wait: 300 },
    { card: true },
    { unsay: true },
    { tap: "#schaak-board [data-sq='f2']" },
    { tap: "#schaak-board [data-sq='f3']", wait: 150 },
    { tap: "#schaak-board [data-sq='e7']" },
    { tap: "#schaak-board [data-sq='e5']", wait: 150 },
    { tap: "#schaak-board [data-sq='g2']" },
    { tap: "#schaak-board [data-sq='g4']", wait: 150 },
    { tap: "#schaak-board [data-sq='d8']" },
    { tap: "#schaak-board [data-sq='h4']", wait: 1700 },
    { tap: '#schaak-undo', wait: 800 },
    // Kleurplaten: colour the background too, and ten new pictures (a parent's mail)
    ...(KLEUREN ? [
      { say: 'De achtergrond inkleuren, en tien nieuwe platen', kicker: 'Op verzoek van een ouder' },
      { tap: '#schaak-back' },
      { tap: "#screen-schaak-menu [data-go='home']" },
      { open: 'kleuren', fast: true },
      { tap: "#kleur-list [data-page='p:zon']", wait: 200 },
      { unsay: true },
      { tap: "#kleur-palette .swatch[data-c='6']" },
      { tap: '#kleur-page', at: [0.06, 0.06], wait: 800 },
      { tap: "#kleur-palette .swatch[data-c='2']" },
      { tap: '#kleur-page', at: [0.5, 0.5], wait: 700 },
      { tap: '#kleur-back' },
      { scroll: "#kleur-list [data-page='p:walvis']", wait: 700 },
    ] : []),
    // and more that is new: the Boekenplank, Kwartet with ten sets, Tekenen's new stamps
    { say: 'Verhalen, Kwartet met tien sets en nieuwe stempels', kicker: 'En verder nieuw' },
    ...(KLEUREN ? [{ tap: "#screen-kleuren-list [data-go='home']" }] : [{ tap: '#schaak-back' }, { tap: "#screen-schaak-menu [data-go='home']" }]),
    { open: 'verhalen-wereld', fast: true },
    { unsay: true },
    { tap: '#verhalen-menu .vh-cover', wait: 800 },
    { tap: '#vh-next', wait: 1000 },
    { tap: '#verhalen-back' },
    { tap: '#verhalen-menu-back' },
    { open: 'kwartet', fast: true, wait: 200 },
    { tap: '.kwartet-opt.sets-10', wait: 1000 },
    { tap: "#screen-kwartet-menu [data-go='home']" },
    { open: 'tekenen', fast: true },
    { tap: '#teken-list .teken-new', wait: 200 },
    { tap: '#teken-stamp' },
    { tap: "#teken-tray [data-stamp='circle']" },
    { tap: '#teken-canvas', at: [0.32, 0.32], wait: 150 },
    { tap: "#teken-palette [data-c='2']" },
    { tap: '#teken-canvas', at: [0.66, 0.42], wait: 1100 },
  ],
};
