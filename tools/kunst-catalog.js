// Kunst (art) catalogue: every picture of every game except Verhalen (tools/verhalen_shots.py has those), as a list
// of [game, id, () => svg] for tools/kunst_shots.py to render one by one. Runs in the browser, served next to web/.
// An entry may instead give { canvas: (ctx, w, h) => … } for art drawn on a canvas (Bubbels, Egeltje, Slangetje).
// Mark, 11 Dec 2026: "Iets meer refined images … visje met zwevende staart". Only an eye sees a picture: this is
// what is looked at (and what the golden copies in tests/golden/kunst/ are made from).

let BASE = '';
const g = (p) => import(`${BASE}/games/${p}`);
const inner = (svg) => String(svg).replace(/^\s*<svg[^>]*>|<\/svg>\s*$/g, '');

/** Every picture, as { game, id, fn }. `base`: where web/ is (the page's own origin in the browser, a file URL in node). */
export async function catalog(base = '') {
  BASE = base;
  const out = [];
  const add = (game, id, fn) => out.push([game, id, fn]);
  const each = (game, ids, fn, pre = '') => ids.forEach((id) => add(game, `${pre}${id}`, () => fn(id)));

  // the home tiles
  const { TILE_ART } = await import(`${BASE}/js/tile-art.js`);
  Object.keys(TILE_ART).forEach((id) => add('tegels', id, () => {
    const t = TILE_ART[id];
    return typeof t === 'string' ? t : (t.svg || t.html || t.art || JSON.stringify(Object.keys(t)));
  }));

  { const a = await g('aankleden/art.js'); const c = await g('aankleden/catalog.js');
    each('aankleden', c.ITEM_IDS, (id) => a.pieceSvg(id, 'blokje'), 'piece.');
    for (const f of Object.keys(a.FRIEND_LOOK)) {
      add('aankleden', `friend.${f}`, () => a.friendSvg(f, []));
      add('aankleden', `friend.${f}.dressed`, () => a.friendSvg(f, ['streep', 'broek', 'strik', 'kroon', 'gympen']));
      add('aankleden', `friend.${f}.jurk`, () => a.friendSvg(f, ['jurk', 'haarstrik', 'vlinder', 'laarzen', 'poes']));
      add('aankleden', `friend.${f}.extras`, () => a.friendSvg(f, ['trui', 'kort', 'pet', 'sjaal', 'zonnebril', 'draak', 'dino', 'sloffen']));
      add('aankleden', `friend.${f}.cape`, () => a.friendSvg(f, ['sterren', 'ruit', 'zonnehoed', 'bril', 'cape', 'vos', 'gympen']));
      add('aankleden', `friend.${f}.feest`, () => a.friendSvg(f, ['feest', 'bloem', 'veren', 'eenhoorn', 'clips']));
      add('aankleden', `dancer.${f}`, () => a.dressedDancerSvg(f, ['streep', 'broek', 'kroon', 'gympen']));
    }
    add('aankleden', 'tile', a.tileSvg); add('aankleden', 'how', a.howSvg); }

  { const a = await g('afval/art.js'); const it = await g('afval/items.js');
    each('afval', it.ITEM_IDS, a.itemSvg, 'item.'); each('afval', it.BIN_IDS, a.binSvg, 'bin.');
    const stages = typeof a.FLOWER_STAGES === 'number' ? a.FLOWER_STAGES : a.FLOWER_STAGES.length;
    for (let s = 0; s < stages; s += 1) add('afval', `flower.${s}`, () => a.flowerSvg(s));
    a.FLOWER_MOODS.forEach((m) => add('afval', `flower.mood.${m}`, () => a.flowerSvg(stages - 1, m)));
    add('afval', 'tile', a.tileSvg); add('afval', 'how', a.howSvg); }

  { const a = await g('baghchal/art.js');
    add('baghchal', 'tiger', () => a.pieceSvg('tiger')); add('baghchal', 'goat', () => a.pieceSvg('goat'));
    add('baghchal', 'sleepy', () => a.sleepyGoatSvg()); add('baghchal', 'grass', () => a.grassSvg());
    add('baghchal', 'board', () => a.boardSvg()); add('baghchal', 'mini', () => a.miniBoardSvg()); add('baghchal', 'tile', a.tileSvg); }

  { const a = await g('beweeg/art.js'); each('beweeg', Object.keys(a.MOVE_ART), a.moveSvg, 'move.');
    add('beweeg', 'tile', a.tileSvg); add('beweeg', 'how', a.howSvg); }

  { const a = await g('blokken/art.js'); const r = await g('blokken/rules.js');
    each('blokken', Object.keys(r.SHAPES), (k) => a.shapeSvg(k), 'shape.'); each('blokken', Object.keys(r.AGES), a.ageArt, 'age.');
    add('blokken', 'tile', a.tileSvg); add('blokken', 'how', a.howSvg);
    Object.keys(a.PAD_ICONS || {}).forEach((k) => add('blokken', `pad.${k}`, () => `<svg viewBox="0 0 24 24">${a.PAD_ICONS[k]}</svg>`)); }

  { const a = await g('dammen/art.js');
    for (const look of a.LOOKS) for (const p of [1, 2]) for (const k of [false, true]) add('dammen', `${look}.${p}${k ? '.king' : ''}`, () => a.pieceSvg(p, k, look));
    a.LOOKS.forEach((look) => add('dammen', `board.${look}`, () => a.boardSvg(8, look))); add('dammen', 'tile', a.tileSvg); }

  { const a = await g('disco/art.js'); const s = await g('disco/songs.js');
    each('disco', Object.keys(a.BUILD), a.dancerSvg, 'dancer.'); each('disco', s.MOVE_IDS, a.moveSvg, 'move.'); each('disco', s.SONG_IDS, a.songSvg, 'song.');
    add('disco', 'ball', a.ballSvg); add('disco', 'spots', a.spotsSvg); add('disco', 'lights', a.lightsSvg); add('disco', 'confetti', a.confettiSvg); add('disco', 'tile', a.tileSvg); }

  { const a = await g('dj/art.js'); const sc = await g('dj/scratch.js');
    each('dj', Object.keys(a.TRACK_LOOK), a.trackSvg, 'track.'); Object.keys(a.TRACK_LOOK).forEach((t) => add('dj', `pad.${t}`, () => a.padSvg(t, 0)));
    each('dj', sc.FX, a.fxSvg, 'fx.');
    add('dj', 'turtle', a.turtleSvg); add('dj', 'hare', a.hareSvg); add('dj', 'rec', () => a.recSvg(false)); add('dj', 'rec.on', () => a.recSvg(true));
    add('dj', 'set', () => a.setSvg(false)); add('dj', 'record', a.recordSvg); add('dj', 'tile', a.tileSvg); }

  { const a = await g('dogudoku/art.js');
    for (let b = 0; b < a.BREED_COUNT; b += 1) add('dogudoku', `dog.${b}`, () => a.dogSvg(b));
    add('dogudoku', 'bush', a.bushSvg); add('dogudoku', 'cross', () => a.crossSvg()); }

  { const a = await g('doolhof/art.js'); const r = await g('doolhof/rules.js');
    add('doolhof', 'hog', () => a.hogSvg()); add('doolhof', 'crow', a.crowSvg); add('doolhof', 'tile', a.tileSvg); each('doolhof', r.MODES, a.modeSvg, 'mode.');
    add('doolhof', 'canvas.hog', { canvas: (ctx) => { a.drawHog(ctx, 60, 60, 100, 'right'); } });
    add('doolhof', 'canvas.hog.walk', { canvas: (ctx) => { a.drawHog(ctx, 60, 60, 100, 'left', { walk: 0.5 }); } });
    add('doolhof', 'canvas.crow', { canvas: (ctx) => { a.drawCrow(ctx, 60, 60, 100, 'left'); } });
    add('doolhof', 'canvas.stone', { canvas: (ctx) => { a.drawStone(ctx, 60, 60, 100, 'k'); } }); }

  { const a = await g('drums/art.js'); const k = await g('drums/kit.js');
    each('drums', k.PAD_IDS, a.padSvg, 'pad.'); each('drums', k.RHYTHM_IDS, a.cardSvg, 'card.'); add('drums', 'tile', a.tileSvg); }

  { const a = await g('ganzen/art.js');
    a.GEESE_LOOK.forEach((_, k) => add('ganzen', `goose.${k}`, () => a.gooseSvg(k, { num: k + 1 })));
    add('ganzen', 'robot', () => `<svg viewBox="0 0 40 40">${a.robotBadge()}</svg>`); add('ganzen', 'kid', a.kidSvg);
    ['goose', 'bridge', 'inn', 'well', 'maze', 'prison', 'death', 'end', 'dice'].forEach((k) => add('ganzen', `icon.${k}`, () => a.iconSvg(k)));
    [1, 2, 3, 4, 5, 6].forEach((n) => add('ganzen', `die.${n}`, () => a.dieSvg(n)));
    a.BOARDS.forEach((b) => add('ganzen', `board.${b}`, () => a.boardThumb(b))); add('ganzen', 'tile', a.tileSvg); }

  { const a = await g('gevoelens/art.js'); const p = await g('gevoelens/pics.js'); const r = await g('gevoelens/rules.js');
    for (const f of r.FRIENDS) a.FACES.forEach((x) => add('gevoelens', `friend.${f}.${x}`, () => a.friendSvg(f, x)));
    each('gevoelens', Object.keys(p.PICS), a.picSvg, 'pic.');
    [0, 1, 2, 3].forEach((l) => add('gevoelens', `meter.${l}`, () => a.meterSvg(l)));
    ['t1', 't2', 't3'].forEach((t) => add('gevoelens', `tier.${t}`, () => a.tierArt(t)));
    add('gevoelens', 'how', a.howSvg); add('gevoelens', 'tile', a.tileSvg); add('gevoelens', 'party', a.partySvg); add('gevoelens', 'smiley', a.smileySvg); }

  { const a = await g('kaart/art.js'); const i = await g('kaart/icons.js');
    add('kaart', 'tile', a.tileSvg); add('kaart', 'how', a.howSvg); each('kaart', Object.keys(i.PROVINCE_ICONS), i.iconSvg, 'icon.'); }

  { const a = await g('kamertje/art.js');
    each('kamertje', a.FRIENDS, (f) => a.friendSvg(f), 'friend.'); [3, 4, 5, 6].forEach((n) => add('kamertje', `size.${n}`, () => a.sizeSvg(n))); add('kamertje', 'tile', a.tileSvg); }

  { const a = await g('kangoeroe/art.js');
    [0, 1, 2].forEach((f) => add('kangoeroe', `roo.${f}`, () => `<svg viewBox="-60 -80 120 120">${a.kangaroo(f)}</svg>`));
    add('kangoeroe', 'tile', a.tileSvg); add('kangoeroe', 'how', a.howSvg); }

  { const a = await g('kermis/art.js'); const co = await g('kermis/colours.js');
    each('kermis', a.ART_IDS, (id) => a.thingSvg(id, co.THINGS[id]?.ink || null), 'thing.'); each('kermis', a.PLAYER_ART_IDS, a.playerSvg, 'player.');
    add('kermis', 'host', () => a.hostSvg()); add('kermis', 'turtle', a.turtleSvg); add('kermis', 'flag', a.flagSvg);
    [1, 2].forEach((n) => add('kermis', `players.${n}`, () => a.playersSvg(n))); add('kermis', 'stall', a.stallSvg); add('kermis', 'tile', a.tileSvg);
    add('kermis', 'yes', () => a.YES_SVG); add('kermis', 'no', () => a.NO_SVG); }

  { const a = await g('keuken/art.js'); const d = await g('keuken/dishes.js');
    each('keuken', Object.keys(a.LOOK), (id) => a.ingredientSvg(id), 'ing.'); each('keuken', Object.keys(a.DISH_TOP), (id) => a.dishSvg(id), 'dish.');
    each('keuken', a.ACT_IDS, (id) => a.actSvg(id), 'act.');
    each('keuken', d.SOURCE_IDS, (id) => a.sourceSvg(id), 'source.');
    add('keuken', 'cloche', () => a.clocheSvg()); add('keuken', 'wall', a.wallSvg); add('keuken', 'cook', () => a.cookSvg()); add('keuken', 'tile', a.tileSvg); add('keuken', 'how', a.howSvg); }

  { const a = await g('kleuren/art.js'); const pg = await g('kleuren/pages.js');
    const pages = [...pg.pictureList().map((p) => pg.pictureKey(p.id)), ...pg.FREE_MANDALA_KEYS].map((k) => pg.pageFor(k)).filter(Boolean);
    for (const page of pages) {
      const id = page.kind === 'picture' ? page.id : page.key.replace(/:/g, '-');
      add('kleuren', `line.${id}`, () => a.pageSvg(page, {}));
      const fills = Object.fromEntries(page.regions.filter((r) => r.line !== false).map((r, k) => [r.id, [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 12][k % 11]]));
      add('kleuren', `kleur.${id}`, () => a.pageSvg(page, fills));
    } }

  { const a = await g('klok/art.js'); const tm = await g('klok/time.js');
    add('klok', 'clock', () => a.clockSvg(3 * 60)); add('klok', 'clock.half', () => a.clockSvg(19 * 60 + 30, { dayPart: true })); add('klok', 'clock.small', () => a.clockSvg(8 * 60, { dayPart: true, small: true }));
    each('klok', tm.MODES, a.modeSvg, 'mode.'); each('klok', a.activityIds ? a.activityIds() : a.ACTIVITY_IDS, a.activitySvg, 'act.');
    add('klok', 'digital', () => a.digitalSvg('07:30')); add('klok', 'strip', () => a.dayStripSvg({ part: 1 })); add('klok', 'alarm', () => a.alarmClockSvg('07:00')); add('klok', 'tile', a.tileSvg); }

  { const a = await g('kralen/art.js');
    ['t1', 't2', 't3'].forEach((t) => add('kralen', `tier.${t}`, () => a.tierArt(t)));
    for (let b = 0; b <= (a.BIRD_BEADS || 6); b += 2) add('kralen', `bird.${b}`, () => a.birdSvg(b));
    a.BIRD_MOODS.forEach((m) => add('kralen', `bird.${m}`, () => a.birdSvg(a.BIRD_BEADS || 6, m)));
    add('kralen', 'tile', a.tileSvg); add('kralen', 'how', a.howSvg); }

  { const a = await g('kwartet/art.js');
    for (const s of a.SETS) each('kwartet', s.cards, (id) => a.pictureSvg(id), `${s.id}.`);
    a.CPU_COLORS.forEach((c, k) => add('kwartet', `robot.${k}`, () => a.robotSvg(c))); add('kwartet', 'tile', a.tileSvg);
    add('kwartet', 'back', () => (a.CARD_BACK.startsWith('<svg') ? a.CARD_BACK : `<svg viewBox="0 0 60 84">${a.CARD_BACK}</svg>`)); }

  { const p = await g('legpuzzel/pictures.js'); const a = await g('legpuzzel/art.js');
    p.PICTURE_IDS.forEach((id) => add('legpuzzel', id, () => p.pictureSvg(id, 400, 300))); add('legpuzzel', 'tile', a.tileSvg); }

  { const p = await g('letters/pictures.js'); const a = await g('letters/art.js'); const r = await g('letters/round.js');
    each('letters', p.PICTURE_IDS, (id) => p.wordPictureSvg(id), 'pic.'); each('letters', r.MODES, (m) => a.modeSvg(m), 'mode.'); add('letters', 'tile', a.tileSvg); }

  { const a = await g('memory/art.js');
    for (const th of a.THEME_IDS) each('memory', a.THEMES[th], (id) => a.cardPictureSvg(id), `${th}.`);
    add('memory', 'back', a.cardBackSvg); add('memory', 'size', () => a.sizeSvg(4, 3)); add('memory', 'tile', a.tileSvg); }

  { const a = await g('mollen/art.js'); const r = await g('mollen/rules.js');
    ['asleep', 'peek'].forEach((m) => add('mollen', `mole.${m}`, () => `<svg viewBox="0 0 100 100">${a.moleSvg(m)}</svg>`));
    [0, 1, 2].forEach((i) => add('mollen', `grass.${i}`, () => `<svg viewBox="0 0 100 100">${a.grassSvg(i)}</svg>`));
    add('mollen', 'sign', () => `<svg viewBox="0 0 100 100">${a.signSvg()}</svg>`);
    [0, 1, 2, 3].forEach((n) => add('mollen', `soil.${n}`, () => `<svg viewBox="0 0 100 100">${a.soilSvg(n, true)}</svg>`));
    add('mollen', 'spade', () => `<svg viewBox="0 0 100 100">${a.spadeSvg()}</svg>`); add('mollen', 'toolsign', () => `<svg viewBox="0 0 100 100">${a.toolSignSvg()}</svg>`);
    each('mollen', Object.keys(r.AGES), a.ageArt, 'age.'); add('mollen', 'tile', a.tileSvg); add('mollen', 'how', a.howSvg); }

  { const a = await g('pachisi/art.js'); const l = await g('pachisi/ludo-art.js');
    a.LOOKS.forEach((_, k) => add('pachisi', `pawn.${k}`, () => a.pawnSvg(k)));
    add('pachisi', 'shell.open', () => a.shellSvg(true)); add('pachisi', 'shell.shut', () => a.shellSvg(false));
    add('pachisi', 'board', () => a.boardSvg()); add('pachisi', 'mini', () => a.miniBoardSvg()); add('pachisi', 'tile', a.tileSvg);
    add('pachisi', 'ludo.board', () => l.boardSvg([0, 1, 2, 3])); add('pachisi', 'ludo.mini', () => l.miniBoardSvg()); add('pachisi', 'ludo.tile', l.tileSvg);
    [1, 6].forEach((n) => add('pachisi', `ludo.die.${n}`, () => l.dieSvg(n))); }

  { const a = await g('papegaai/art.js');
    add('papegaai', 'parrot', () => a.parrotSvg()); add('papegaai', 'tile', a.tileSvg); each('papegaai', a.SIGN_IDS, a.voiceSvg, 'voice.'); }

  { const a = await g('piano/art.js'); const s = await g('piano/songs.js');
    add('piano', 'tile', a.tileSvg); each('piano', s.SONG_IDS, a.cardSvg, 'card.'); }

  { const a = await g('xylofoon/art.js');
    add('xylofoon', 'tile', a.tileSvg); add('xylofoon', 'how', a.howSvg); each('xylofoon', ['free', 'echo', 'hout', 'metaal'], a.cardSvg, 'card.'); }

  { const a = await g('picturedoku/art.js');
    for (let v = 1; v <= 9; v += 1) add('picturedoku', `pic.${v}`, () => a.pictureSvg(v));
    for (let v = 1; v <= 9; v += 1) add('picturedoku', `num.${v}`, () => a.numberSvg(v)); }

  { const a = await g('planeten/art.js');
    each('planeten', Object.keys(a.DRAW_SIZE), (id) => a.planetSvg(id), 'planet.'); each('planeten', Object.keys(a.MOON_ART), (id) => a.bodySvg(id), 'moon.');
    a.SUN_MOODS.forEach((m) => add('planeten', `sun.${m}`, () => a.sunSvg(m)));
    ['aarde', 'maan', 'jupiter'].forEach((id) => add('planeten', `jump.${id}`, () => a.jumpSvg(id, { cm: 40, jumped: true, gas: id === 'jupiter' })));
    ['t1', 't2', 't3'].forEach((t) => add('planeten', `tier.${t}`, () => a.tierArt(t)));
    add('planeten', 'how', a.howSvg); add('planeten', 'tile', a.tileSvg); }

  { const a = await g('schaak/art.js'); const r = await g('schaak/rules.js');
    for (const c of [r.WHITE, r.BLACK]) for (const k of [r.KING, r.QUEEN, r.ROOK, r.BISHOP, r.KNIGHT, r.PAWN]) add('schaak', `${c}${k}`, () => a.pieceSvg(c, k)); add('schaak', 'tile', a.tileSvg); }

  { const a = await g('schenken/art.js');
    a.SIGN_IDS.forEach((s, c) => add('schenken', `sign.${s}`, () => a.signSvg(c)));
    add('schenken', 'glass', () => a.glassSvg([0, 1, 2], 3)); add('schenken', 'glass.done', () => a.glassSvg([3, 3, 3], 3, { done: true }));
    Object.keys(a.ANIMAL_LOOKS).forEach((an, k) => a.SEAT_MOODS.forEach((m) => { if (m === 'wait' || m === 'drink' || m === 'party' || k < 2) add('schenken', `seat.${an}.${m}`, () => a.seatSvg(k % 8, an, m, m === 'drink' ? 'drink' : m === 'yum' || m === 'happy' ? 'empty' : 'none')); }));
    add('schenken', 'tile', a.tileSvg); add('schenken', 'how', a.howSvg); }

  { const a = await g('slang/art.js'); const r = await g('slang/rules.js');
    add('slang', 'snake', () => a.snakeSvg()); a.FRUIT_COLORS.forEach((_, i) => add('slang', `fruit.${i}`, () => a.colorFruitSvg(i)));
    [1, 2, 3].forEach((n) => add('slang', `num.${n}`, () => a.numberFruitSvg(n))); each('slang', r.MODES, a.modeSvg, 'mode.');
    Object.keys(r.WORDS).forEach((id) => add('slang', `word.${id}`, () => a.wordPictureSvg(id)));
    add('slang', 'canvas.snake', { canvas: (ctx) => { a.drawSnake(ctx, [[3, 2], [2, 2], [1, 2], [1, 3], [1, 4]], 40, 'right', { tongue: true }); } }); }

  { const a = await g('sps/art.js');
    ['steen', 'papier', 'schaar'].forEach((h) => add('sps', `hand.${h}`, () => a.handSvg(h)));
    Object.keys(a.FRIEND_LOOK).forEach((f) => ['', 'happy', 'win', 'sad', 'think'].forEach((m) => add('sps', `friend.${f}.${m || 'plain'}`, () => a.friendSvg(f, m))));
    add('sps', 'why', () => a.whySvg('steen')); add('sps', 'rules', a.rulesSvg); add('sps', 'tile', a.tileSvg); }

  { const a = await g('treintje/art.js'); const ge = await g('treintje/generate.js');
    add('treintje', 'train', a.trainSvg); each('treintje', Object.keys(ge.AGES), a.ageArt, 'age.'); add('treintje', 'tile', a.tileSvg); }

  { const a = await g('tuintje/art.js'); const ga = await g('tuintje/garden-art.js');
    add('tuintje', 'scene.day', () => a.sceneSvg(false, false)); add('tuintje', 'scene.night', () => a.sceneSvg(true, false)); add('tuintje', 'scene.snow', () => a.sceneSvg(false, true));
    each('tuintje', Object.keys(ga.GARDEN_ART), (id) => a.itemSvg(id), 'item.');
    Object.keys(a.OWN_PAGES).forEach((k) => add('tuintje', `own.${k}`, () => `<svg viewBox="30 4 140 190">${a.ownFlowerArt(k, {})}</svg>`));
    add('tuintje', 'tile', a.tileSvg); add('tuintje', 'how', a.howSvg); }

  { const a = await g('verf/art.js');
    add('verf', 'palette', () => a.paletteSvg({ drops: { r: 1, y: 1 }, mixed: true })); add('verf', 'wheel', () => a.wheelSvg());
    ['t1', 't2', 't3'].forEach((t) => add('verf', `tier.${t}`, () => a.tierArt(t)));
    add('verf', 'studio', a.studioArt); add('verf', 'patterns', a.patternsArt); add('verf', 'tile', a.tileSvg); add('verf', 'how', () => a.howSvg('t1'));
    (a.OWN_THINGS || []).forEach((id) => add('verf', `thing.${id}`, () => a.thingSvg(id, id === 'druiven' ? '#7b4bb8' : '#8e5bd6'))); }

  { const a = await g('verstop/art.js');
    Object.keys(a.ANIMALS).forEach((id) => add('verstop', `animal.${id}`, () => a.figureSvg({ kind: 'animal', id })));
    Object.keys(a.ANIMALS).slice(0, 3).forEach((id, k) => { const f = ['scarf', 'bow', 'flower'][k]; add('verstop', `animal.${id}.${f}`, () => a.figureSvg({ kind: 'animal', id, feature: f })); });
    Object.keys(a.CREATURES).forEach((id) => add('verstop', `creature.${id}`, () => a.figureSvg({ kind: 'creature', id })));
    Object.keys(a.SPOT_ART).forEach((k) => add('verstop', `spot.${k}`, () => a.spotSvg(k, { kind: 'animal', id: 'rabbit' })));
    Object.keys(a.SCENE_COLORS).forEach((s) => add('verstop', `scene.${s}`, () => a.sceneSvg(s)));
    add('verstop', 'tile', a.tileSvg); add('verstop', 'how', a.howSvg); }

  { const a = await g('vier/art.js');
    a.TOKENS.forEach((tk) => add('vier', `token.${tk.id}`, () => a.tokenSvg(tk.id)));
    add('vier', 'robot', () => a.robotSvg()); add('vier', 'duo', () => a.duoSvg()); add('vier', 'phones', () => a.phonesSvg()); add('vier', 'board', () => a.boardSvg(7, 6));
    add('vier', 'trophy', () => (a.TROPHY.startsWith('<svg') ? a.TROPHY : `<svg viewBox="0 0 64 64">${a.TROPHY}</svg>`)); }

  { const a = await g('winkel/art.js');
    [1, 2, 5, 10, 20, 50, 100, 200].forEach((d) => add('winkel', `coin.${d}`, () => a.coinSvg(d)));
    [500, 1000, 2000].forEach((d) => add('winkel', `note.${d}`, () => a.noteSvg(d)));
    [1, 5, 10, 25, 100, 500].forEach((d) => add('winkel', `usd.${d}`, () => a.moneySvg(d, { cur: 'usd' })));
    each('winkel', Object.keys(a.ITEM_ART), (id) => a.itemSvg(id), 'item.');
    add('winkel', 'keeper', () => a.keeperSvg()); add('winkel', 'till', a.tillSvg); add('winkel', 'bag', () => a.bagSvg('apple')); add('winkel', 'tile', a.tileSvg); add('winkel', 'how', () => a.howSvg()); }

  { const a = await g('woordzoeker/art.js'); add('woordzoeker', 'tile', a.tileSvg); add('woordzoeker', 'how', () => a.howSvg('nl')); }
  { const a = await g('zweeds/art.js');
    ['A', 'D'].forEach((d) => add('zweeds', `arrow.${d}`, () => a.arrowSvg(d)));
    add('zweeds', 'bubble', () => a.bubbleSvg()); add('zweeds', 'tile', a.tileSvg); add('zweeds', 'how', () => a.howSvg('nl')); }

  { const b = await import(`${BASE}/js/bubble-art.js`);
    b.COLORS.forEach((col, i) => add('bubbels', `bubble.${i}`, { canvas: (ctx, w) => b.drawBubble(ctx, w / 2, w / 2, w * 0.42, col) })); }

  return out.map(([game, id, fn]) => ({ game, id, fn, inner }));
}
