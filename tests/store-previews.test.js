// The App Store app previews (tools/store_previews.mjs; docs/release.md, "App previews"): Apple's sizes and length,
// and captions that keep Apple's and our rules (no price, no "free", nothing seasonal, the purchase said on the last line).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAPTIONS, DEVICES, END_SECONDS, FPS, PARTS, XFADE } from '../tools/store_previews.mjs';

test('each device films at an exact scale to a size Apple accepts for its preview type', () => {
  const apple = { IPHONE_67: [886, 1920], IPAD_PRO_3GEN_129: [1200, 1600] }; // App Store Connect Help, app preview specifications
  for (const [name, d] of Object.entries(DEVICES)) {
    assert.deepEqual([d.out.width, d.out.height], apple[d.previewType], name);
    assert.equal(d.css.width * d.scale, d.out.width, `${name}: width`);
    assert.equal(d.css.height * d.scale, d.out.height, `${name}: height`);
    assert.equal(d.out.width % 2, 0, `${name}: yuv420p needs an even width`);
  }
  assert.ok(FPS <= 30);
});

test('the preview is 15-30 s, with room for the last line and a poster', () => {
  const total = PARTS.reduce((s, p) => s + p.seconds, 0) + XFADE;
  assert.ok(total >= 15 && total <= 30, `${total} s`);
  const last = PARTS.at(-1);
  assert.ok(last.end && last.seconds > END_SECONDS + 3, 'the last part carries its caption and then the last line');
  assert.equal(PARTS.filter((p) => p.poster).length, 1);
  for (const p of PARTS) for (const d of Object.keys(DEVICES)) assert.ok(Math.abs(p.at[d]) < 1, `${p.id} ${d}: caption place`);
});

test('the captions: one per part in every language, short, no price, no free, nothing seasonal', () => {
  const bad = /€|\$|£|\d+[.,]\d\d|gratis|\bfree\b|kerst|christmas|winter|nieuw|\bnew\b|2026|2027/i;
  for (const [lang, c] of Object.entries(CAPTIONS)) {
    for (const p of PARTS) {
      assert.ok(c[p.id], `${lang}: ${p.id}`);
      assert.ok(c[p.id].length <= 40, `${lang} ${p.id}: ${c[p.id].length} characters`);
      assert.doesNotMatch(c[p.id], bad, `${lang} ${p.id}`);
    }
    assert.equal(c.end.length, 2);
    for (const line of c.end) assert.doesNotMatch(line, bad, `${lang} end`);
  }
  // App Review 2.3.2: the preview says that part of what it shows needs the purchase
  assert.match(CAPTIONS.nl.end[1], /volledige versie/);
  assert.match(CAPTIONS.en.end[1], /full version/);
  // one English for en-GB and en-US: no word that differs
  assert.doesNotMatch(Object.values(CAPTIONS.en).flat().join(' '), /colou?r|favou?r|centre|center|maths?\b/i);
});
