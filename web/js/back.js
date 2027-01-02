// The Android back button (Capacitor App plugin's `backButton` event). Pure decision, so it can be
// tested: what one press does, given where the child is.
//   a card being busy with the store   -> nothing (the purchase is in flight)
//   a card on the game screen          -> back to the level list (leaves the level)
//   a card on the Slangetje board      -> its menu (the pause card, the end card, the how-to card)
//   any other card or the parental gate -> close it
//   playing a level                    -> pause it (a second press then leaves the level)
//   a Dogudoku or Picturedoku puzzle   -> its puzzle list (the board is kept for this session)
//   a Paartjes (Memory) game           -> its menu (the game is kept: "keep playing")
//   a jigsaw (Legpuzzel)               -> its menu (the puzzle is kept: "keep puzzling")
//   a Schuifpuzzel (or its card)       -> its menu (the puzzle is kept: "keep playing")
//   Zoek de verschillen (or its card)  -> its menu (the puzzle is kept: "keep playing")
//   a Glijhockey match                 -> its pause card; a card over it (pause, how-to, end) -> its menu
//   a Flipperkast game                 -> its pause card; a card over it (pause, how-to, win) -> its menu
//   a Vier op een rij game             -> its menu (the game is kept: "keep playing")
//   Vier op een rij on two phones      -> its menu (the connection closes; spike, ?test&coop)
//   a Dammen game                      -> its menu (the game is kept: "keep playing")
//   a Tijgers en geitjes game          -> its menu (the game is kept: "keep playing")
//   a Kamertje verhuren game           -> its menu (the game is kept: "keep playing")
//   a Schaken game                     -> its menu (the game is kept: "keep playing")
//   a Ganzenbord game                  -> its menu (the game is kept: "keep playing")
//   a Pachisi game                     -> its menu (the game is kept: "keep playing")
//   a Kwartet game (or its pass card)  -> its menu (the game is kept: "keep playing")
//   a Slangetje round                  -> its menu (the round is kept: "keep playing")
//   a colouring page                   -> the list of pages (the page is saved)
//   a Leren tekenen lesson (or a card) -> a card closes; else its menu (the lesson waits: "Verder tekenen")
//   a drawing                          -> an open row of stamps or mirror choices closes; else
//                                         "my drawings" (the drawing is saved, or a card asks first)
//   a Klok kijken round (or its card)  -> its menu (the round is kept: "keep playing")
//   the Klok kijken menu               -> from one kind of round to the kinds, then home
//   a Letters round (or its card)      -> its menu (the round is kept: "keep playing")
//   the Letters menu                   -> from one kind of round to the kinds, then home
//   a Verstoppertje round (or its card) -> its menu (the round is kept: "keep playing")
//   a Treintje puzzle (or its card)    -> its menu (the puzzle is kept: "keep playing")
//   a Kangoeroe round (or its card)    -> its menu (the round is kept: "keep playing")
//   a Tafels round (or its card)       -> its menu (the round is kept: "keep playing")
//   a Tafelbord game (or its card)     -> the Tafels menu (the game is kept: "Verder met Tafelbord")
//   a Blikjes spuiten round (or card)  -> the Tafels menu (the round is kept: "Verder met Blikjes spuiten")
//   a Winkeltje round (or its card)    -> its menu (the round is kept: "keep playing")
//   a Kaartpuzzel round (or its card)  -> its menu (the round is kept: "keep playing")
//   a Keukentje round (or its card)    -> its menu (the round is kept: "keep playing")
//   a Kleurenkermis round (or its card) -> its menu (the round or race is kept: "keep playing")
//   a Blokkenregen round (or its card) -> its menu (the round is kept: "keep playing")
//   a Mollentuin garden (or its card)  -> its menu (the garden is kept: "keep playing")
//   a Steen, papier, schaar match      -> its menu (the match is kept: "keep playing")
//   a Kralenketting round (or its card) -> its menu (the round is kept: "keep playing")
//   a Verf mengen round, the studio (or its card) -> its menu (a round is kept: "keep playing")
//   a Planeten round, Het zonnestelsel (or a card) -> its menu (a round is kept: "keep playing")
//   a Dierenweetjes card (or a card over it) -> its menu; a card of this week back to the week's cards
//   a Zo zit dat card or end card (or a card over it) -> its menu of sets
//   a Verhalen story (or a card)       -> the story picker (the page is kept: "keep reading")
//   an Egeltje garden (or its card)    -> its menu (the round is kept: "keep playing")
//   the Egeltje menu                   -> from one kind of round to the kinds, then home
//   the piano                        -> a song goes to the song list, free play to the home screen
//   the piano's song list            -> free play (the piano)
//   the end card of a song           -> the song list
//   the xylophone                    -> Echo goes to its menu, free play to the home screen
//   the xylophone's menu             -> free play (the bars)
//   a card over the xylophone        -> its menu (the how-to card of Echo, the end of a round)
//   the drum kit                       -> a rhythm goes to the rhythm list, free play to the home screen
//   the drums' rhythm list             -> free play (the kit)
//   the end card of a rhythm           -> the rhythm list
//   Papegaai (the parrot)              -> the home screen (leaving drops the recording)
//   the Lachspiegel mirror             -> its menu (the camera stops; nothing is kept)
//   Disco, DJ-set                      -> the home screen (the music stops; a recording is kept)
//   an Afval sorteren round (or its card) -> its menu (the round is kept: "keep playing")
//   a Gevoelens round (or its card)   -> its menu (the round is kept: "keep playing")
//   a Limonade level (or its card)     -> its menu (the level is kept: "keep playing")
//   a Woordzoeker puzzle (or its card) -> its menu (the puzzle is kept: "keep searching")
//   a Zweedse puzzel (or its card)     -> its menu (the puzzle is kept: "keep puzzling")
//   a Beweegdisco session (or its card) -> its menu (the session waits: "keep moving")
//   Aankleden's dressing room          -> its menu (who to dress; every outfit is kept)
//   colouring an own piece in Aankleden -> the dressing room (the colours are kept)
//   Mijn tuintje                       -> the home screen (the garden is kept)
//   colouring an own flower            -> the garden (the colours are kept)
//   Speelplek                          -> the home screen (every place is kept as it was left)
//   Verbind de puntjes, its colouring (or its card) -> its menu (the picture is kept: "keep playing")
//   Voortgang overzetten               -> the settings (a card there: cancel, or reload after "Klaar")
//   Over Bazibo                        -> the settings
//   a level or puzzle list, settings   -> the home screen
//   the home screen                    -> leave the app
export function backAction({ screen, overlay = 'none' }) {
  if (overlay === 'busy') return 'ignore';
  if (overlay === 'card') return screen === 'game' ? 'levels' : screen === 'glijhockey' ? 'glijhockey-menu' : screen === 'flipperkast' ? 'flipperkast-menu' : screen === 'slang' ? 'slang-menu' : screen === 'kwartet' ? 'kwartet-menu' : screen === 'klok' ? 'klok-menu' : screen === 'letters' ? 'letters-menu' : screen === 'doolhof' ? 'doolhof-menu' : screen === 'verstop' ? 'verstop-menu' : screen === 'treintje' ? 'treintje-menu' : screen === 'kangoeroe' ? 'kangoeroe-menu' : screen === 'tafels' ? 'tafels-menu' : screen === 'tafels-bord' ? 'tafels-bord-menu' : screen === 'tafels-blik' ? 'tafels-blik-menu' : screen === 'keuken' ? 'keuken-menu' : screen === 'kermis' ? 'kermis-menu' : screen === 'kralen' ? 'kralen-menu' : screen === 'planeten' ? 'planeten-menu' : screen === 'verhalen' ? 'verhalen-menu' : screen === 'weetjes' ? 'weetjes-menu' : screen === 'uitleg' ? 'uitleg-menu' : screen === 'verf' ? 'verf-menu' : screen === 'woordzoeker' ? 'woordzoeker-menu' : screen === 'zweeds' ? 'zweeds-menu' : screen === 'sps' ? 'sps-menu' : screen === 'mollen' ? 'mollen-menu' : screen === 'groei' ? 'groei-menu' : screen === 'schuif' ? 'schuif-menu' : screen === 'stapeltjes' ? 'stapeltjes-menu' : screen === 'verschillen' ? 'verschillen-menu' : screen === 'blokken' ? 'blokken-menu' : screen === 'afval' ? 'afval-menu' : screen === 'voeren' ? 'voeren-menu' : screen === 'eieren' ? 'eieren-menu' : screen === 'reis' ? 'reis-menu' : screen === 'reis-boek' ? 'reis-boek-menu' : screen === 'moestuin' ? 'moestuin-menu' : screen === 'trekker' ? 'trekker-menu' : screen === 'wiebijwie' ? 'wiebijwie-menu' : screen === 'geluiden' ? 'geluiden-menu' : screen === 'gevoelens' ? 'gevoelens-menu' : screen === 'schenken' ? 'schenken-menu' : screen === 'codeer' ? 'codeer-menu' : screen === 'puntjes' ? 'puntjes-menu' : screen === 'puntjes-kleur' ? 'puntjes-menu' : screen === 'elastiek' ? 'elastiek-menu' : screen === 'beweeg' ? 'beweeg-menu' : screen === 'kleurvanger' ? 'kleurvanger-menu' : screen === 'winkel' ? 'winkel-menu' : screen === 'kaart' ? 'kaart-menu' : screen === 'piano' ? 'piano-songs' : screen === 'xylofoon' ? 'xylofoon-menu' : screen === 'drums' ? 'drums-list' : screen === 'transfer' ? 'transfer-card' : 'close';
  if (screen === 'game') return 'pause';
  if (screen === 'dogudoku') return 'dogudoku-levels';
  if (screen === 'picturedoku') return 'picturedoku-levels';
  if (screen === 'memory') return 'memory-menu';
  if (screen === 'legpuzzel') return 'legpuzzel-menu';
  if (screen === 'schuif') return 'schuif-menu'; // the puzzle is kept: Verder spelen
  if (screen === 'stapeltjes') return 'stapeltjes-menu'; // the stack is kept: Verder spelen
  if (screen === 'verschillen') return 'verschillen-menu'; // the puzzle is kept: Verder spelen
  if (screen === 'vier') return 'vier-menu';
  if (screen === 'vier-coop') return 'vier-coop-back';
  if (screen === 'dammen') return 'dammen-menu';
  if (screen === 'baghchal') return 'baghchal-menu';
  if (screen === 'kamertje') return 'kamertje-menu';
  if (screen === 'schaak') return 'schaak-menu';
  if (screen === 'ganzen') return 'ganzen-menu';
  if (screen === 'pachisi') return 'pachisi-menu';
  if (screen === 'kwartet') return 'kwartet-menu';
  if (screen === 'slang') return 'slang-menu';
  if (screen === 'kleuren') return 'kleuren-list';
  if (screen === 'kleuren-foto') return 'kleuren-foto-back'; // the print panel back to colouring, else the list
  if (screen === 'tekenen') return 'tekenen-list';
  if (screen === 'tekenles') return 'tekenles-menu';
  if (screen === 'klok') return 'klok-menu';
  if (screen === 'klok-menu') return 'klok-menu-back';
  if (screen === 'letters') return 'letters-menu';
  if (screen === 'letters-menu') return 'letters-menu-back';
  if (screen === 'verstop') return 'verstop-menu';
  if (screen === 'treintje') return 'treintje-menu';
  if (screen === 'kangoeroe') return 'kangoeroe-menu';
  if (screen === 'tafels') return 'tafels-menu';
  if (screen === 'tafels-bord') return 'tafels-bord-menu';
  if (screen === 'tafels-blik') return 'tafels-blik-menu';
  if (screen === 'winkel') return 'winkel-menu';
  if (screen === 'kaart') return 'kaart-menu';
  if (screen === 'keuken') return 'keuken-menu';
  if (screen === 'kermis') return 'kermis-menu';
  if (screen === 'kralen') return 'kralen-menu';
  if (screen === 'planeten') return 'planeten-menu';
  if (screen === 'verhalen') return 'verhalen-menu';
  if (screen === 'weetjes') return 'weetjes-menu'; // a card of the week back to the week, the rest to the menu (weetjes.js leave)
  if (screen === 'uitleg') return 'uitleg-menu'; // Zo zit dat: a card or the end card back to the sets (uitleg.js leave)
  if (screen === 'verf') return 'verf-menu';
  if (screen === 'woordzoeker') return 'woordzoeker-menu';
  if (screen === 'zweeds') return 'zweeds-menu';
  if (screen === 'aankleden') return 'aankleden-menu';
  if (screen === 'aankleden-kleur') return 'aankleden-room';
  if (screen === 'aankleden-print') return 'aankleden-room';
  if (screen === 'tuintje') return 'tuintje-leave';
  if (screen === 'tuintje-kleur') return 'tuintje-garden';
  if (screen === 'speelplek') return 'speelplek-leave';
  if (screen === 'rusttafel') return 'rusttafel-menu'; // one press leaves the scene, as the screen's own back button
  if (screen === 'sps') return 'sps-menu';
  if (screen === 'lachspiegel') return 'lachspiegel-menu';
  if (screen === 'mollen') return 'mollen-menu';
  if (screen === 'groei') return 'groei-menu'; // the board is kept: Verder spelen
  if (screen === 'blokken') return 'blokken-menu';
  if (screen === 'glijhockey') return 'glijhockey-pause'; // a match is paused (its card), never left by one press
  if (screen === 'flipperkast') return 'flipperkast-pause'; // a game is paused (its card), never left by one press
  if (screen === 'afval') return 'afval-menu';
  if (screen === 'voeren') return 'voeren-menu';
  if (screen === 'eieren') return 'eieren-menu';
  if (screen === 'moestuin') return 'moestuin-menu';
  if (screen === 'trekker') return 'trekker-menu';
  if (screen === 'reis') return 'reis-menu';
  if (screen === 'reis-boek') return 'reis-boek-menu';
  if (screen === 'wiebijwie') return 'wiebijwie-menu';
  if (screen === 'geluiden') return 'geluiden-menu';
  if (screen === 'gevoelens') return 'gevoelens-menu';
  if (screen === 'gevoelens-vandaag' || screen === 'gevoelens-teken') return 'gevoelens-menu'; // nothing is kept
  if (screen === 'schenken') return 'schenken-menu';
  if (screen === 'codeer') return 'codeer-menu'; // the puzzle is kept: Verder spelen
  if (screen === 'puntjes' || screen === 'puntjes-kleur') return 'puntjes-menu'; // the picture is kept: Verder spelen
  if (screen === 'elastiek') return 'elastiek-menu'; // the board is kept: Verder spelen
  if (screen === 'beweeg') return 'beweeg-menu';
  if (screen === 'kleurvanger') return 'kleurvanger-menu';
  if (screen === 'doolhof') return 'doolhof-menu';
  if (screen === 'doolhof-menu') return 'doolhof-menu-back';
  if (screen === 'piano') return 'piano-back';
  if (screen === 'piano-songs') return 'piano-songs-back';
  if (screen === 'xylofoon') return 'xylofoon-back';
  if (screen === 'xylofoon-menu') return 'xylofoon-menu-back';
  if (screen === 'drums') return 'drums-back';
  if (screen === 'drums-list') return 'drums-list-back';
  if (screen === 'transfer') return 'settings';
  if (screen === 'about') return 'settings';
  if (screen === 'sections') return 'settings'; // Onderdelen op het beginscherm (flag 'ouders-secties')
  if (screen === 'speeltijd') return 'settings'; // Rustig stoppen (flag 'ouders-speeltijd')
  if (screen === 'voorlezen') return 'settings'; // Voorlezen (flag 'voorlezen')
  if (screen === 'groeien') return 'settings'; // Groeiend plantje of diertje (flag 'ouders-groeien')
  if (screen === 'home') return 'exit';
  return 'home';
}
