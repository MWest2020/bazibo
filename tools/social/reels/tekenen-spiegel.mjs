// Reel (c): Tekenen with the mirror (8 lines): a few strokes become a flower, then stamps. The
// mirror and the stamps are in the full version; the reel shows them as a parent who has it sees
// them. Only what is live: the extra tools of Tekenen (flags tekenen-tools, -stempels2, -kleurwiel)
// are still 'test' and do not show on production. npm run reel -- tekenen-spiegel
const canvas = '#teken-canvas';
export default {
  id: 'reel-tekenen-spiegel',
  games: ['tekenen'],
  intro: { tag: 'Creatief', group: 'creative', title: 'Teken met een spiegel', lead: 'Eén lijn wordt een bloem' },
  outro: { title: 'Speel gratis op bazibo.nl', lead: 'Leerspelletjes voor 3 tot 10 jaar' },
  steps: [
    { wait: 300 },
    { open: 'tekenen', wait: 800 },
    { tap: '#teken-list .teken-new', wait: 800 },
    { tap: '#teken-mirror', wait: 600 },
    { tap: "#teken-tray [data-n='8']", wait: 600 },
    { tap: ".teken-size[data-z='2']", wait: 300 },
    { tap: "#teken-palette [data-c='9']", wait: 300 },
    { path: canvas, points: [[0.5, 0.47], [0.57, 0.36], [0.58, 0.22], [0.5, 0.12], [0.42, 0.22], [0.43, 0.36], [0.5, 0.47]], ms: 1400, wait: 700 },
    { tap: "#teken-palette [data-c='8']", wait: 300 },
    { path: canvas, points: [[0.5, 0.3], [0.53, 0.24], [0.5, 0.19], [0.47, 0.24], [0.5, 0.3]], ms: 900, wait: 600 },
    { tap: "#teken-palette [data-c='2']", wait: 300 },
    { path: canvas, points: [[0.5, 0.5], [0.56, 0.47], [0.58, 0.42]], ms: 600, wait: 600 },
    { tap: "#teken-palette [data-c='7']", wait: 300 },
    { tap: '#teken-stamp', wait: 500 },
    { tap: "#teken-tray [data-stamp='star']", wait: 400 },
    { tap: canvas, at: [0.5, 0.06], wait: 700 },
    { tap: "#teken-palette [data-c='0']", wait: 300 },
    { tap: '#teken-stamp', wait: 500 },
    { tap: "#teken-tray [data-stamp='heart']", wait: 400 },
    { tap: canvas, at: [0.36, 0.13], wait: 1300 },
    { tap: '#teken-done', wait: 1800 },
  ],
};
