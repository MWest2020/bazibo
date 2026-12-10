// Reel (b): Kaartpuzzel, the Netherlands (live since 8 Dec 2026, flag kaart-nl): round 1 for 6-8,
// six provinces dragged into place, each with its fact, then the stars. The round's pieces come in a
// fixed order (rounds.js seeds it by the round id). npm run reel -- kaart-nl
const drop = (id, wait = 1300) => ({ drag: `#km-tray .km-chip[data-id='${id}']`, to: `#km-regions .km-reg[data-id='${id}']`, dy: 44, ms: 750, wait });
export default {
  id: 'reel-kaart-nl',
  games: ['kaart'],
  intro: { tag: 'Leren', group: 'learning', title: 'De provincies op hun plek', lead: 'Kaartpuzzel: Nederland' },
  outro: { title: 'Speel gratis op bazibo.nl', lead: 'Leerspelletjes voor 3 tot 10 jaar' },
  steps: [
    { wait: 300 },
    { open: 'kaart', wait: 800 },
    { tap: "#kaart-menu .km-pack[data-pack='nl']", wait: 400 },
    { tap: "#kaart-tiers [data-round='nl-t1-1']", wait: 900 },
    { card: true, wait: 700 },
    drop('NB'), drop('NH'), drop('ZH'), drop('FR'), drop('OV'),
    drop('GE', 2400),
  ],
};
