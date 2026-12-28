# Store listing (American English, en-US)

American English for the US storefronts (Play en-US, App Store en-US), next to the British English of
`listing-en.md` (en-GB): Mark's mail of 24 Dec 2026 on the US analysis, the default "apart". Keep the two in step.
Prepared, not submitted: `tools/store-to-fastlane.mjs` uses it only once the release flag `'en-us'` is `true` (the app
then says Sort the Trash and Coloring too), and it reaches the stores with the next store release, on Mark's word. The store's limit is in brackets. The app follows the device language
(Dutch, English or German) and can be switched in Settings. The brand name lives in `web/js/brand.js`;
if it changes (issue #2), change this text too.

## Name (30)

Bazibo: kids learning games

## Subtitle, App Store only (30)

No ads. Ever.

## Short description, Play only (80)

Kids games from age 3, no ads: puzzles, letters, math, telling time. Offline.

## Promotional text, App Store only (170)

New: the home screen in eleven sections, and you choose which ones your child sees. Over 50 games, like Bubble Shooter, Pairs and Jigsaw. No ads, no tracking.

## Keywords, App Store only (100, commas without spaces)

jigsaw,pairs,quartets,piano,sudoku,four in a row,checkers,coloring,telling time,bubble shooter

## Description (4000)

Kids games with no ads and no tracking: over 50 games from age 3, for toddlers, preschoolers and older kids. Puzzles, board games, stories, drawing, music and learning games for letters, math, money and telling time. Works offline.

BOOKSHELF (FREE)
• Stories: short stories with pictures.
• Animal facts and That’s How: about animals and how things work, every fact with its source.

LEARNING GAMES
• Telling Time: set the clock to "half past two" or say what time it is, up to every minute.
• Letters: find the same letter, a pictured word's first letter, and build a word.
• Little Hedgehog: pick up letters or numbers in order in a maze.
• Kangaroo Hops: adding and taking away in hops on a number line. Up to 10 free; up to 20 and 100 in the full version.
• Little Shop and Little Kitchen: pay the mouse with coins and bills; what goes into bread or pizza?
• Map Puzzle: the continents, Europe, the Netherlands, the US or the UK. Free: the continents, and every puzzle with borders.
• Planets and Feelings: put every planet in its place; which face fits a little story?
• Connect the Dots and Rubber Band Board: dot to dot, then color in; stretch rubber bands and copy shapes.
• Color Fair, Sort the Trash and Bead Patterns: colors, sorting, patterns.

PUZZLES
• Dogudoku: hide the puppies, one per row and column, never side by side. 48 puzzles.
• Picturedoku: sudoku with pictures, no numbers or reading needed, up to 9 by 9. 60 puzzles.
• Spot the Difference: two pictures from the stories, 3, 5 or 7 differences by age. No timer.
• Pairs: on your own, together or against the computer. Full version: more cards and pictures.
• Jigsaw: 9, 16 and 25 pieces; full version: up to 60 pieces and more pictures.
• Hide and Seek: where is the hedgehog? Under a stone, behind a bush?
• Train Tracks: one track through every square, and the little train sets off. Ages 3-5 free.
• Sliding Puzzle, Grow Tiles, Mole Garden and Lemonade: calm thinking puzzles.
• Word Search and Picture Crossword: word puzzles with pictures, from age 4.

BOARD GAMES: TOGETHER OR AGAINST THE COMPUTER
• Four in a Row, and three in a row for little ones.
• Checkers: puppy against kitten, or classic. Full version: 10 by 10 too.
• Chess with all the real rules: tap a piece to see where it may go.
• Dots and Boxes: close a box and it is yours.
• Game of the Goose: your child counts every square.
• Ludo and Pachisi (from India), Tigers and Goats (Bagh-Chal, from Nepal), Quartets and Rock, Paper, Scissors.

CREATIVE
• Coloring: 23 pictures from age 3, mandalas from age 7.
• Drawing and Mixing Paint: with a finger and an eraser; what do yellow and blue make?
• Dress Up and My Garden: dress Disco's friends, make a garden.
• Piano and Drums: the next key or drum lights up.
• Parrot: the parrot repeats what you say. Your voice stays on the device.
• Disco and DJ Set: songs, dancers, loops and sliders.

ACTION
• Bubble Shooter: aim and pop three of the same color. 30 levels.
• Glide Hockey: two players on one screen, or against gentle Ball.
• Snake: eat numbers or letters in order, or fruit of the right color. Never game over.
• Block Rain and Move Disco: fill a row, and dance along yourself.

MADE FOR CHILDREN
• Every color has its own symbol or pattern, so color-blind children can play too.
• Big buttons, short texts; the app follows the device language (or pick one).
• Read aloud, as an option: off by default; a parent turns it on in Settings › For parents. A speaker button reads the explanations aloud, in the app's own voice. Nothing is sent.

NO ADS, NO TRACKING
• No ads, accounts or trackers: we collect nothing about your child. PEGI 3.
• Every game has a free part. Paying once unlocks everything, in every game, including later ones, plus endless new puzzles, mandalas and rounds. No subscription. Buying and links out of the app: only after a question for parents.

Privacy and roadmap: https://bazibo.nl
Open source (MIT): https://github.com/MWest2020/bazibo

## In-app product

- Product ID: `unlock_all` (Play: one-time product; App Store: non-consumable)
- Name: Full version
- Description: Everything in every game. Pay once, no subscription.
- Price: € 1.00 on Google Play, € 0.99 on the App Store (its price point nearest to € 1; the stores convert it for other countries)
- US price: $0.99 on both stores. The App Store already charges $0.99; Google Play converted € 1.00 to $1.09 (24 Dec
  2026) and gets $0.99 by hand with `tools/play_price.py --usd 0.99 --commit` on Mark's OK (dry run without `--commit`;
  roll back with `--usd 1.09 --commit`).

## Category and contact

- Play: Games › Educational (or Games › Puzzle); tags: Kids, Bubble shooter, Puzzle, Board game, Card game. App Store (since 1.16.0):
  primary Education, secondary Games › Family and Puzzle; not in the Kids category, see `forms.md` and #166.
- Contact email: hallo@bazibo.nl
- Website: https://bazibo.nl/
- Privacy policy URL: https://bazibo.nl/en/privacy/
