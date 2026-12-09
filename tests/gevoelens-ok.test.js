// Gevoelens: oké, "gewoon oké" (release flag gevoelens-ok; Mark's mail of 9 Dec 2026: "Kind vroeg ook om
// een ok-emotie als keuze. denk wel een goede in het gevoelens-spelletje voor age 4-5"): a seventh face
// where the child picks one (Hoe voel jij je vandaag?, Teken een gevoel), after the nice ones and before the
// difficult ones; drawn like the other faces; words in NL, EN and DE; on the nice side of the 2:1 rule, and
// never a feeling of the picture stories, so no round changes. The tests pass the flag to pickOrder
// themselves, so they hold whatever the flag says.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  OK, FEELINGS, POSITIVE, HARD, isPositive, PICK_ORDER, PICK_ORDER_OK, pickOrder, TIER_IDS, makeRound, fixedRound,
  ROUNDS_PER_TIER, balance, moments, MIN_RATIO, MIXED, METERS, STORIES, FRIENDS,
} from '../web/games/gevoelens/rules.js';
import { FACES, friendSvg, headSvg, feelingFace } from '../web/games/gevoelens/art.js';
import { allStrings } from '../web/js/i18n.js';
import '../web/games/gevoelens/strings.js';
import { RELEASE } from '../web/js/release.js';

const DIR = new URL('../web/games/gevoelens/', import.meta.url);

test('the flag is a kill-switch line (true, false or test)', () => {
  assert.ok([true, false, 'test'].includes(RELEASE['gevoelens-ok']));
});

test('the faces to pick: six without the flag, seven with oké after the nice ones and before the difficult ones', () => {
  assert.equal(OK, 'oke');
  assert.deepEqual(pickOrder(false), PICK_ORDER);
  assert.equal(PICK_ORDER.length, 6);
  assert.ok(!PICK_ORDER.includes(OK));
  assert.deepEqual(pickOrder(true), PICK_ORDER_OK);
  assert.deepEqual([...PICK_ORDER_OK], ['blij', 'trots', 'verrast', 'oke', 'verdrietig', 'boos', 'bang']);
  // every feeling stays there, so a child who feels sad can say so
  assert.deepEqual(PICK_ORDER_OK.filter((f) => f !== OK), [...PICK_ORDER]);
  const k = PICK_ORDER_OK.indexOf(OK);
  assert.ok(PICK_ORDER_OK.slice(0, k).every((f) => isPositive(f) && f !== OK), 'the nice ones before oké');
  assert.ok(PICK_ORDER_OK.slice(k + 1).every((f) => HARD.includes(f)), 'the difficult ones after it');
});

test('2:1: oké counts on the nice side, and is never in a round, so no round changes', () => {
  assert.ok(POSITIVE.includes(OK) && isPositive(OK) && !HARD.includes(OK));
  assert.ok(!FEELINGS.includes(OK), 'not a feeling of the picture stories');
  assert.ok(!STORIES.some((s) => s.feeling === OK));
  assert.ok(!MIXED.some((m) => m.ok.includes(OK) || m.away.includes(OK)));
  assert.ok(!METERS.some((m) => m.feeling === OK));
  assert.deepEqual(balance([{ kind: 'face', right: OK }]), { pos: 1, hard: 0 }, 'should it ever be a moment: a nice one');
  for (const tier of TIER_IDS) {
    const rounds = [];
    for (let r = 1; r <= ROUNDS_PER_TIER; r++) rounds.push(fixedRound(`${tier}-${r}`));
    for (let seed = 1; seed <= 200; seed++) rounds.push(makeRound({ tier, seed: seed * 7907 }));
    for (const qs of rounds) {
      for (const q of qs) {
        assert.ok(!moments(q).includes(OK), `${tier}: oké is never a story's feeling`);
        assert.ok(!(q.options || []).includes(OK), `${tier}: oké is never an option of a round`);
      }
      const b = balance(qs);
      assert.ok(b.pos >= MIN_RATIO * b.hard, `${tier}: ${b.pos} nice, ${b.hard} difficult`);
    }
  }
});

test('the oké face: every friend, clean, its own face (not blij, not rustig), a gentle smile without a tear', () => {
  assert.ok(FACES.includes(OK));
  for (const id of FRIENDS) {
    const s = friendSvg(id, OK);
    assert.ok(!/\sid=|url\(|style=|<text|NaN|undefined/.test(s), `${id}: clean`);
    assert.notEqual(s, friendSvg(id, 'blij'), `${id}: oké is not drawn happy`);
    assert.notEqual(s, friendSvg(id, 'rustig'), `${id}: oké is not rustig`);
    assert.notEqual(headSvg(id, OK), headSvg(id, 'rustig'));
  }
  const face = feelingFace(OK, 50, 60, '#f00');
  assert.ok(!face.includes('#7bdff2'), 'no tear');
  assert.ok(!/<ellipse/.test(face), 'no open mouth');
});

test('the words for oké in NL, EN and DE, always "du", a kind line with the name', () => {
  const s = allStrings();
  assert.equal(s.nl['gevoelens.feeling.oke'], 'oké');
  assert.equal(s.en['gevoelens.feeling.oke'], 'okay');
  assert.equal(s.de['gevoelens.feeling.oke'], 'ganz okay');
  for (const l of ['nl', 'en', 'de']) {
    assert.ok(s[l]['gevoelens.todayTitle.oke'], `${l}: title`);
    assert.match(s[l]['gevoelens.today.oke'], /\{name\}/, `${l}: Bol's line names the friend`);
  }
  assert.match(s.de['gevoelens.todayTitle.oke'], /okay/);
  for (const k of ['gevoelens.todayTitle.oke', 'gevoelens.today.oke']) assert.doesNotMatch(s.de[k], /\b(Sie|Ihnen|Ihr)\b/, `de ${k}: du, never Sie`);
  // the drawing page's lines read well with it
  assert.equal(s.nl['gevoelens.drawLead'].replace('{feeling}', s.nl['gevoelens.feeling.oke']), 'Teken een oké gezicht.');
});

test('extras.js: both pick screens take their faces from pickOrder with the flag, the today pick still goes nowhere', () => {
  const src = readFileSync(new URL('extras.js', DIR), 'utf8');
  assert.match(src, /isOn\('gevoelens-ok'\)/);
  assert.match(src, /pickOrder\(isOn\('gevoelens-ok'\)\)/);
  assert.doesNotMatch(src.replace(/\/\/.*$/gm, ''), /PICK_ORDER/, 'no screen keeps the old fixed list');
  assert.equal((src.match(/for \(const f of faces\(\)\)/g) || []).length, 2, 'Hoe voel jij je vandaag? and Teken een gevoel');
  const todayHandler = src.slice(src.indexOf("$('#gv-today-faces').addEventListener"), src.indexOf("$('#gv-today-skip')"));
  assert.ok(todayHandler.length > 100);
  assert.ok(!/store\.|game\b|page\b|localStorage|sessionStorage|fetch|console\./.test(todayHandler), 'the today pick goes nowhere');
  const css = readFileSync(new URL('gevoelens.css', DIR), 'utf8');
  assert.match(css, /\.gv-today-faces\[data-count='7'\]/, 'seven faces have their own grid');
});
