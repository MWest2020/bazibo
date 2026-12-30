import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backAction } from '../web/js/back.js';

test('back: leaves the app only from the home screen', () => {
  assert.equal(backAction({ screen: 'home' }), 'exit');
  assert.equal(backAction({ screen: 'settings' }), 'home');
  assert.equal(backAction({ screen: 'transfer' }), 'settings'); // Voortgang overzetten -> settings
  assert.equal(backAction({ screen: 'transfer', overlay: 'card' }), 'transfer-card');
  assert.equal(backAction({ screen: 'about' }), 'settings'); // Over Bazibo -> settings
  assert.equal(backAction({ screen: 'sections' }), 'settings'); // Onderdelen op het beginscherm -> settings
  assert.equal(backAction({ screen: 'speeltijd' }), 'settings'); // Rustig stoppen -> settings
  assert.equal(backAction({ screen: 'levels' }), 'home');
});

test('back: playing a level pauses first, a card on the game screen leaves the level', () => {
  assert.equal(backAction({ screen: 'game' }), 'pause');
  assert.equal(backAction({ screen: 'game', overlay: 'card' }), 'levels');
});

test('back: other cards and the parental gate close; a busy store card is left alone', () => {
  assert.equal(backAction({ screen: 'home', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'settings', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'levels', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'game', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'home', overlay: 'busy' }), 'ignore');
});

test('back: a Dogudoku puzzle goes to its list, the list to home, a card there closes', () => {
  assert.equal(backAction({ screen: 'dogudoku' }), 'dogudoku-levels');
  assert.equal(backAction({ screen: 'dogudoku-levels' }), 'home');
  assert.equal(backAction({ screen: 'dogudoku', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'dogudoku', overlay: 'busy' }), 'ignore');
});

test('back: a Picturedoku puzzle goes to its list, the list to home', () => {
  assert.equal(backAction({ screen: 'picturedoku' }), 'picturedoku-levels');
  assert.equal(backAction({ screen: 'picturedoku-levels' }), 'home');
  assert.equal(backAction({ screen: 'picturedoku', overlay: 'card' }), 'close');
  // Vier op een rij: the board goes to its menu (the game is kept), the menu goes home
  assert.equal(backAction({ screen: 'memory' }), 'memory-menu');
  assert.equal(backAction({ screen: 'memory-menu' }), 'home');
  assert.equal(backAction({ screen: 'memory', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'legpuzzel' }), 'legpuzzel-menu');
  assert.equal(backAction({ screen: 'legpuzzel-menu' }), 'home');
  assert.equal(backAction({ screen: 'legpuzzel', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'schuif' }), 'schuif-menu');
  assert.equal(backAction({ screen: 'schuif', overlay: 'card' }), 'schuif-menu');
  assert.equal(backAction({ screen: 'stapeltjes' }), 'stapeltjes-menu');
  assert.equal(backAction({ screen: 'stapeltjes', overlay: 'card' }), 'stapeltjes-menu');
  assert.equal(backAction({ screen: 'verschillen' }), 'verschillen-menu');
  assert.equal(backAction({ screen: 'verschillen', overlay: 'card' }), 'verschillen-menu');
  assert.equal(backAction({ screen: 'verschillen-menu' }), 'home');
  // Glijhockey: a match pauses (its card); a card over it (pause, how-to, end) goes to the menu
  assert.equal(backAction({ screen: 'glijhockey' }), 'glijhockey-pause');
  assert.equal(backAction({ screen: 'glijhockey', overlay: 'card' }), 'glijhockey-menu');
  assert.equal(backAction({ screen: 'glijhockey-menu' }), 'home');
  // Flipperkast: a game pauses (its card); a card over it (pause, how-to, win) goes to the menu
  assert.equal(backAction({ screen: 'flipperkast' }), 'flipperkast-pause');
  assert.equal(backAction({ screen: 'flipperkast', overlay: 'card' }), 'flipperkast-menu');
  assert.equal(backAction({ screen: 'flipperkast-menu' }), 'home');
  // Rusttafel: the device's back button leaves the scene at once (as one tap on the screen's own); a card closes
  assert.equal(backAction({ screen: 'rusttafel' }), 'rusttafel-menu');
  assert.equal(backAction({ screen: 'rusttafel', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'rusttafel-menu' }), 'home');
  assert.equal(backAction({ screen: 'vier' }), 'vier-menu');
  assert.equal(backAction({ screen: 'vier-menu' }), 'home');
  assert.equal(backAction({ screen: 'vier', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'vier-coop' }), 'vier-coop-back'); // two phones (spike): closes the connection
  assert.equal(backAction({ screen: 'dammen' }), 'dammen-menu');
  assert.equal(backAction({ screen: 'dammen-menu' }), 'home');
  assert.equal(backAction({ screen: 'dammen', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'dammen', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'baghchal' }), 'baghchal-menu'); // the game is kept
  assert.equal(backAction({ screen: 'baghchal-menu' }), 'home');
  assert.equal(backAction({ screen: 'baghchal', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'baghchal-menu', overlay: 'card' }), 'close'); // the offer for a locked level
  assert.equal(backAction({ screen: 'baghchal', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'kamertje' }), 'kamertje-menu'); // the game is kept
  assert.equal(backAction({ screen: 'kamertje-menu' }), 'home');
  assert.equal(backAction({ screen: 'kamertje', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'kamertje-menu', overlay: 'card' }), 'close'); // the offer for a locked board or level
  assert.equal(backAction({ screen: 'schaak' }), 'schaak-menu'); // the game is kept
  assert.equal(backAction({ screen: 'schaak-menu' }), 'home');
  assert.equal(backAction({ screen: 'schaak', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'schaak-menu', overlay: 'card' }), 'close'); // the offer for a locked level
  assert.equal(backAction({ screen: 'ganzen' }), 'ganzen-menu');
  assert.equal(backAction({ screen: 'pachisi' }), 'pachisi-menu'); // the game is kept
  assert.equal(backAction({ screen: 'pachisi-menu' }), 'home');
  assert.equal(backAction({ screen: 'pachisi', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'pachisi', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'kwartet' }), 'kwartet-menu');
  assert.equal(backAction({ screen: 'kwartet-menu' }), 'home');
  assert.equal(backAction({ screen: 'kwartet', overlay: 'card' }), 'kwartet-menu'); // the pass card or the end card
  assert.equal(backAction({ screen: 'ganzen-menu' }), 'home');
  assert.equal(backAction({ screen: 'ganzen', overlay: 'card' }), 'close');
});

test('back: a Slangetje round goes to its menu (kept), a card on the board too, the menu goes home', () => {
  assert.equal(backAction({ screen: 'slang' }), 'slang-menu');
  assert.equal(backAction({ screen: 'slang', overlay: 'card' }), 'slang-menu');
  assert.equal(backAction({ screen: 'slang', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'slang-menu' }), 'home');
  assert.equal(backAction({ screen: 'slang-menu', overlay: 'card' }), 'close');
});

test('back: a Klok kijken round goes to its menu (kept), a card on it too, the menu goes home', () => {
  assert.equal(backAction({ screen: 'klok' }), 'klok-menu');
  assert.equal(backAction({ screen: 'klok', overlay: 'card' }), 'klok-menu');
  assert.equal(backAction({ screen: 'klok', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'klok-menu' }), 'klok-menu-back'); // to the kinds of round, then home
  assert.equal(backAction({ screen: 'klok-menu', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'letters' }), 'letters-menu');
  assert.equal(backAction({ screen: 'letters', overlay: 'card' }), 'letters-menu');
  assert.equal(backAction({ screen: 'letters-menu' }), 'letters-menu-back');
  assert.equal(backAction({ screen: 'letters-menu', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'verstop' }), 'verstop-menu'); // the round is kept
  assert.equal(backAction({ screen: 'verstop', overlay: 'card' }), 'verstop-menu'); // the how-to and the end card
  assert.equal(backAction({ screen: 'verstop', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'verstop-menu' }), 'home');
  assert.equal(backAction({ screen: 'verstop-menu', overlay: 'card' }), 'close'); // the offer for a locked round
  assert.equal(backAction({ screen: 'treintje' }), 'treintje-menu'); // the puzzle is kept
  assert.equal(backAction({ screen: 'treintje', overlay: 'card' }), 'treintje-menu'); // the how-to and the end card
  assert.equal(backAction({ screen: 'treintje', overlay: 'busy' }), 'ignore'); // making a puzzle
  assert.equal(backAction({ screen: 'treintje-menu' }), 'home');
  assert.equal(backAction({ screen: 'treintje-menu', overlay: 'card' }), 'close'); // the offer for a locked age
  assert.equal(backAction({ screen: 'kangoeroe' }), 'kangoeroe-menu'); // the round is kept
  assert.equal(backAction({ screen: 'kangoeroe', overlay: 'card' }), 'kangoeroe-menu'); // the how-to and the end card
  assert.equal(backAction({ screen: 'kangoeroe', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'kangoeroe-menu' }), 'home');
  assert.equal(backAction({ screen: 'kangoeroe-menu', overlay: 'card' }), 'close'); // the offer for a locked round
  assert.equal(backAction({ screen: 'tafels' }), 'tafels-menu'); // the round is kept
  assert.equal(backAction({ screen: 'tafels', overlay: 'card' }), 'tafels-menu'); // the how-to and the end card
  assert.equal(backAction({ screen: 'tafels', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'tafels-menu' }), 'home');
  assert.equal(backAction({ screen: 'tafels-menu', overlay: 'card' }), 'close'); // the offer for a locked table
  assert.equal(backAction({ screen: 'keuken' }), 'keuken-menu'); // the round is kept
  assert.equal(backAction({ screen: 'keuken', overlay: 'card' }), 'keuken-menu'); // the how-to and the end card
  assert.equal(backAction({ screen: 'keuken', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'keuken-menu' }), 'home');
  assert.equal(backAction({ screen: 'keuken-menu', overlay: 'card' }), 'close'); // the offer for a locked round
  assert.equal(backAction({ screen: 'kermis' }), 'kermis-menu'); // the round or race is kept
  assert.equal(backAction({ screen: 'kermis', overlay: 'card' }), 'kermis-menu'); // the how-to, race and end cards
  assert.equal(backAction({ screen: 'kermis', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'kermis-menu' }), 'home');
  assert.equal(backAction({ screen: 'kermis-menu', overlay: 'card' }), 'close'); // the offer for a locked round
  assert.equal(backAction({ screen: 'winkel' }), 'winkel-menu'); // the round is kept
  assert.equal(backAction({ screen: 'winkel', overlay: 'card' }), 'winkel-menu'); // the how-to and the end card
  assert.equal(backAction({ screen: 'winkel', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'winkel-menu' }), 'home');
  assert.equal(backAction({ screen: 'winkel-menu', overlay: 'card' }), 'close'); // the offer for a locked round
  assert.equal(backAction({ screen: 'kaart' }), 'kaart-menu'); // the round is kept
  assert.equal(backAction({ screen: 'kaart', overlay: 'card' }), 'kaart-menu'); // the how-to and the end card
  assert.equal(backAction({ screen: 'kaart', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'kaart-menu' }), 'home');
  assert.equal(backAction({ screen: 'kaart-menu', overlay: 'card' }), 'close'); // the country picker, the offer
  assert.equal(backAction({ screen: 'doolhof' }), 'doolhof-menu');
  assert.equal(backAction({ screen: 'doolhof', overlay: 'card' }), 'doolhof-menu');
  assert.equal(backAction({ screen: 'doolhof-menu' }), 'doolhof-menu-back');
  assert.equal(backAction({ screen: 'doolhof-menu', overlay: 'card' }), 'close');
});

test('back: the xylophone goes from Echo to its menu and from free play home; the menu goes to free play', () => {
  assert.equal(backAction({ screen: 'xylofoon' }), 'xylofoon-back'); // Echo -> the menu, free play -> home (xylofoon.js)
  assert.equal(backAction({ screen: 'xylofoon', overlay: 'card' }), 'xylofoon-menu'); // Echo's how-to card or end card
  assert.equal(backAction({ screen: 'xylofoon', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'xylofoon-menu' }), 'xylofoon-menu-back');
  assert.equal(backAction({ screen: 'xylofoon-menu', overlay: 'card' }), 'close'); // the offer for the Klokkenspel
});

test('back: the piano goes from a song to the song list and from free play home; the list goes to free play', () => {
  assert.equal(backAction({ screen: 'piano' }), 'piano-back'); // a song -> the list, free play -> home (piano.js)
  assert.equal(backAction({ screen: 'piano', overlay: 'card' }), 'piano-songs'); // the end card of a song
  assert.equal(backAction({ screen: 'piano', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'piano-songs' }), 'piano-songs-back');
  assert.equal(backAction({ screen: 'piano-songs', overlay: 'card' }), 'close'); // the offer for a locked song
});

test('back: the drum kit goes from a rhythm to the rhythm list and from free play home; the list goes to free play', () => {
  // batch 2 (1 Dec 2026): Disco and DJ-set go home (the music stops), Afval sorteren and Limonade to their menu
  assert.equal(backAction({ screen: 'disco' }), 'home');
  assert.equal(backAction({ screen: 'disco', overlay: 'card' }), 'close'); // the offer for a locked song
  assert.equal(backAction({ screen: 'dj' }), 'home');
  assert.equal(backAction({ screen: 'afval' }), 'afval-menu');
  assert.equal(backAction({ screen: 'afval', overlay: 'card' }), 'afval-menu');
  assert.equal(backAction({ screen: 'afval-menu' }), 'home');
  assert.equal(backAction({ screen: 'planeten' }), 'planeten-menu'); // a round is kept: Verder spelen
  assert.equal(backAction({ screen: 'planeten', overlay: 'card' }), 'planeten-menu');
  assert.equal(backAction({ screen: 'planeten-menu' }), 'home');
  assert.equal(backAction({ screen: 'verhalen' }), 'verhalen-menu'); // the page is kept: Verder lezen
  assert.equal(backAction({ screen: 'verhalen', overlay: 'card' }), 'verhalen-menu');
  assert.equal(backAction({ screen: 'verhalen-menu' }), 'home');
  assert.equal(backAction({ screen: 'schenken' }), 'schenken-menu');
  assert.equal(backAction({ screen: 'schenken', overlay: 'card' }), 'schenken-menu');
  assert.equal(backAction({ screen: 'schenken-menu', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'beweeg' }), 'beweeg-menu'); // the session waits (pause)
  assert.equal(backAction({ screen: 'woordzoeker' }), 'woordzoeker-menu'); // the puzzle is kept
  assert.equal(backAction({ screen: 'woordzoeker', overlay: 'card' }), 'woordzoeker-menu');
  assert.equal(backAction({ screen: 'woordzoeker-menu' }), 'home');
  assert.equal(backAction({ screen: 'zweeds' }), 'zweeds-menu'); // the puzzle is kept
  assert.equal(backAction({ screen: 'zweeds', overlay: 'card' }), 'zweeds-menu');
  assert.equal(backAction({ screen: 'zweeds-menu' }), 'home');
  assert.equal(backAction({ screen: 'aankleden' }), 'aankleden-menu'); // every outfit is kept
  assert.equal(backAction({ screen: 'aankleden-kleur' }), 'aankleden-room'); // the colours are kept
  assert.equal(backAction({ screen: 'aankleden-print' }), 'aankleden-room'); // the print is kept
  assert.equal(backAction({ screen: 'aankleden', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'aankleden-menu' }), 'home');
  assert.equal(backAction({ screen: 'tuintje' }), 'tuintje-leave'); // the garden is kept
  assert.equal(backAction({ screen: 'tuintje-kleur' }), 'tuintje-garden'); // the colours are kept
  assert.equal(backAction({ screen: 'tuintje', overlay: 'card' }), 'close');
  assert.equal(backAction({ screen: 'gevoelens' }), 'gevoelens-menu'); // the round is kept
  assert.equal(backAction({ screen: 'gevoelens', overlay: 'card' }), 'gevoelens-menu');
  assert.equal(backAction({ screen: 'gevoelens-menu' }), 'home');
  assert.equal(backAction({ screen: 'gevoelens-vandaag' }), 'gevoelens-menu');
  assert.equal(backAction({ screen: 'gevoelens-teken' }), 'gevoelens-menu'); // the drawing is dropped
  assert.equal(backAction({ screen: 'beweeg', overlay: 'card' }), 'beweeg-menu');
  assert.equal(backAction({ screen: 'beweeg-menu' }), 'home');
  assert.equal(backAction({ screen: 'drums' }), 'drums-back'); // a rhythm -> the list, free play -> home (drums.js)
  assert.equal(backAction({ screen: 'drums', overlay: 'card' }), 'drums-list'); // the end card of a rhythm
  assert.equal(backAction({ screen: 'drums', overlay: 'busy' }), 'ignore');
  assert.equal(backAction({ screen: 'drums-list' }), 'drums-list-back');
  assert.equal(backAction({ screen: 'drums-list', overlay: 'card' }), 'close'); // the offer for a locked rhythm
});
