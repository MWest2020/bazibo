// Reel (a): Bol gets dressed in Aankleden, then dances in Disco in that outfit (the dressed-up
// friend in Disco is live since 5 Dec 2026, flag aankleden-friend). Real taps and drags, the game's
// own music. npm run reel -- aankleden-disco
export default {
  id: 'reel-aankleden-disco',
  games: ['aankleden', 'disco'],
  intro: { tag: 'Creatief', group: 'creative', title: 'Bol aankleden, en dan dansen', lead: 'Aankleden en Disco' },
  outro: { title: 'Speel gratis op bazibo.nl', lead: 'Leerspelletjes voor 3 tot 10 jaar' },
  steps: [
    { wait: 300 },
    { open: 'aankleden', wait: 800 },
    { tap: "#aankleden-menu [data-friend='bol']", wait: 900 },
    { card: true, wait: 500 },
    { drag: "#ak-items [data-item='sterren']", to: '#ak-friend', ms: 650, wait: 700 },
    { tap: "#ak-tabs [data-tab='bottoms']", wait: 350 },
    { drag: "#ak-items [data-item='rok']", to: '#ak-friend', ms: 650, wait: 700 },
    { tap: "#ak-tabs [data-tab='extras']", wait: 350 },
    { tap: "#ak-items [data-item='kroon']", wait: 700 },
    { tap: "#ak-tabs [data-tab='shoes']", wait: 350 },
    { drag: "#ak-items [data-item='laarzen']", to: '#ak-friend', ms: 650, wait: 900 },
    { tap: '#ak-back', wait: 450 },
    { tap: '#aankleden-menu-back', wait: 500 },
    { open: 'disco', wait: 900 },
    { tap: "#dc-songs [data-song='blokjes']", wait: 1400 },
    { tap: "#dc-moves [data-move='jump']", wait: 1100 },
    { tap: '#dc-dancers .dn-bol', wait: 1100 },
    { tap: "#dc-moves [data-move='spin']", wait: 1100 },
    { tap: '#dc-confetti-btn', wait: 1600 },
  ],
};
