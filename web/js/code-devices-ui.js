// Settings › Voor ouders: the code of the store purchase ('app-code-ophalen', the apps only) and the devices of a
// code ('apparaten-vergeten', web and apps). One code for all our apps (Mark, 16 Dec 2026), the calls in
// code-devices.js, docs/reference/one-code-all-apps.md. main.js calls this only with one of the flags on; nothing
// of it is in index.html.
//
// Everything here is behind the parental gate (`askParent`). The card with the store purchase's code never names a
// price, a link or buying anywhere: only that the code lets the parent use what was bought on the website and other
// devices (Google Play Payments policy; App Store guidelines 3.1.1 and 3.1.3(b)). The website is named as plain
// text, never a link.
//
// 'Dit apparaat vergeten' takes the code off this device too (the honest, simple choice: a device the server no
// longer counts does not keep what the code opened); a store purchase in the app stays as it is.
import { claimCode, forgetDevices, appName, APP_ID, DEVICE_LIMIT, OTHER_APP_LIMIT } from './code-devices.js';
import { markTest } from './release.js';

/**
 * deps: $, t, askParent, showOverlay, hideOverlay, tap, starting,
 *   claimOn, forgetOn          the two flags
 *   otherOn                    the flag 'code-andere-apps': "Deze code werkt in meerdere apps van ons." wherever a code is
 *                              shown (Mark, 23 Dec 2026; no single app named: Mark's mail of 24 Dec 2026, "Niet 1 app
 *                              noemen"), and on the website a button "Zie welke apps" to westerweel.work's page about the
 *                              code, behind the parental gate; in the apps only the line, no link and no address (Google
 *                              Play Payments policy section 4, Apple 3.1.1/3.1.3; store-compliance.md rule 4). Also a small
 *                              block under Over Bazibo (Mark: "En ook ergens in de over ons pagina in de app"), apart from
 *                              his own words (AGENTS.md): on the website always, in the apps only once the full version is
 *                              open (store-compliance.md rule 6)
 *   openPage()                 opens that page outside Bazibo (main.js openOutside), after the gate
 *   owned()                    is the full version open on this device (the apps show the Over Bazibo block only then)
 *   native()                   the app's store adapter (billing-native.js) or null: ownedByStore(), proof()
 *   code()                     the code adapter (unlock-code.js createCodeBilling) or null: drop(), counted()
 *   kept()                     the code kept on this device (storage.js loadWebUnlock) or null
 *   canForget()                may this page reach the forget address (the apps: only with 'app-code-tellen')
 *   device()                   this device's random id (unlock-code.js deviceId)
 *   verify(code)               the offline check of a code (unlock-code.js verifyCode with the key)
 *   afterChange()              Settings drawn again (a dropped code, a new count)
 *   inApp                      inside the Android or iOS app: the other apps and the website are named only once a code is
 *                              there (the code card, the limit message, the claimed code), never on the empty entry card
 *                              (store-compliance.md)
 *   linkInApp                  the apps too open westerweel.work's page about the code, behind the parental gate (#540, flag
 *                              'app-code-link'; Mark's mail of 25 Dec 2026: "Link. Zeker. Zit toch achter ouderslot."); still
 *                              only where a code is there (rule 6), never on the paywall or the empty entry card
 *   fetchFn                    for the tests only
 * Returns { render, setCount(count, code), limitCard(code, retry, { gate }), line(code), entryLine(), otherLine(), otherButton(),
 *   forget(scope, code, then), fetchMine(), myCode(), canForget() }.
 */
export function setupCodeDevices(deps) {
  const { $, t, askParent, showOverlay, hideOverlay, tap, starting, claimOn, forgetOn, otherOn = false, openPage = () => {}, owned = () => false, native, code, kept, canForget, device, verify, afterChange = () => {}, fetchFn, inApp = false, linkInApp = false } = deps;
  // where the button to westerweel.work's page is shown: the website, and the apps with 'app-code-link' (#540)
  const pageOut = !inApp || linkInApp;
  // what the server last said about one code this session (never stored): { code, devices?, limit?, home? }; the home is
  // the code's home app ('bazibo', 'zirabo', ...; unknown: Bazibo's wording). Only used for that same code.
  let known = null;
  const about = (c) => (c && known?.code === c ? known : null);
  const net = fetchFn ? { fetchFn } : {};

  // ---------- the block in Settings ----------
  const block = document.createElement('div');
  block.className = 'setting';
  block.id = 'setting-code-devices';
  block.hidden = true;
  const head = document.createElement('h3');
  const text = document.createElement('p');
  text.className = 'setting-text';
  const mine = document.createElement('button');
  mine.type = 'button';
  mine.id = 'btn-my-code';
  mine.className = 'btn secondary wide';
  mine.hidden = true;
  const devices = document.createElement('button');
  devices.type = 'button';
  devices.id = 'btn-code-devices';
  devices.className = 'btn secondary wide';
  devices.hidden = true;
  // 'code-andere-apps', the website only: which apps take the code (westerweel.work), behind the gate
  const which = document.createElement('button');
  which.type = 'button';
  which.id = 'btn-code-apps';
  which.className = 'btn secondary wide';
  which.hidden = true;
  block.append(head, text, mine, devices, which);
  ($('#setting-parents') || $('#btn-about').closest('.setting')).after(block);

  // ---------- Over Bazibo: one code for several apps, a block of its own under Mark's words ----------
  const aboutBlock = document.createElement('div');
  aboutBlock.className = 'about-code';
  aboutBlock.id = 'about-code';
  aboutBlock.hidden = true;
  const aboutText = document.createElement('p');
  aboutText.id = 'about-code-text';
  aboutBlock.append(aboutText);
  // which apps, on westerweel.work, behind the gate (as the westerweel.work footer): the website, the apps with 'app-code-link'
  const aboutWhich = pageOut ? document.createElement('button') : null;
  if (aboutWhich) {
    aboutWhich.type = 'button';
    aboutWhich.id = 'btn-about-code';
    aboutWhich.className = 'btn secondary';
    aboutBlock.append(aboutWhich);
    aboutWhich.addEventListener('click', () => {
      if (starting()) return;
      tap();
      askParent(() => (hideOverlay(), openPage()));
    });
  }
  $('#screen-about .about-text')?.after(aboutBlock);

  const storeOwned = () => !!native()?.ownedByStore?.();
  // 'Mijn code' (Mark's mail of 24 Dec 2026, 10:32: "eenmaal unlock, zie je bij full version de code niet ... Ik denk bij
  // For Parent (and caretakers) een tile met My code"; flag 'code-andere-apps'): the code that opened the full version on
  // this device, to copy; after a store purchase (no code) a short honest card instead
  const keptOpen = () => (otherOn && owned() ? kept()?.code || null : null);
  const claims = () => claimOn && storeOwned() && !keptOpen(); // the store purchase's code from the issuer ('app-code-ophalen')
  const showMine = () => claims() || !!keptOpen() || (otherOn && owned() && storeOwned());
  const showDevices = () => forgetOn && !!kept()?.code && canForget();
  // a code is kept on this device: say it opens our other apps too
  const showOther = () => otherOn && !!kept()?.code;
  // Over Bazibo's block: the website always; the apps only once the full version is open (rule 6: nothing about where
  // else a code works before a code or a purchase is there)
  const showAbout = () => otherOn && (!inApp || !!owned());

  function render() {
    head.textContent = t('myCode.title');
    const c = kept()?.code;
    text.textContent = c ? join(line(c), showOther() ? otherLine() : '') : '';
    mine.textContent = t(claims() ? 'myCode.get' : 'myCode.tile');
    devices.textContent = t('devices.open');
    // "Zie welke apps" opens westerweel.work's page (the website, the apps with 'app-code-link'); else a card with the line
    which.textContent = t(pageOut ? 'code.otherAppsMore' : 'code.otherAppsTile');
    mine.hidden = !showMine();
    devices.hidden = !showDevices();
    which.hidden = !showOther();
    block.hidden = mine.hidden && devices.hidden && !showOther();
    // acceptance only (release.js): the red marks, while these flags are 'test'
    markTest(mine, claims() ? 'app-code-ophalen' : 'code-andere-apps');
    markTest(devices, 'apparaten-vergeten');
    markTest(which, inApp && linkInApp ? 'app-code-link' : 'code-andere-apps');
    markTest(text, text.textContent && (showOther() ? 'code-andere-apps' : 'apparaten-vergeten'));
    aboutText.textContent = t('about.oneCode');
    if (aboutWhich) aboutWhich.textContent = t('code.otherAppsMore');
    aboutBlock.hidden = !showAbout();
    markTest(aboutBlock, showAbout() && (inApp && linkInApp ? 'app-code-link' : 'code-andere-apps'));
  }

  mine.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => myCode());
  });
  devices.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => devicesCard());
  });
  which.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => (pageOut ? (hideOverlay(), openPage()) : otherCard()));
  });

  /** The apps without 'app-code-link': the line on a card, no way out of the app and no address. */
  function otherCard() {
    showOverlay({ title: t('code.otherAppsTile'), text: otherLine(), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
  }

  /** "Deze code werkt in meerdere apps van ons." ('code-andere-apps'), or ''. No single app named (Mark, 24 Dec 2026). Only
   *  where a code is there (an entered, kept or claimed code), never on the paywall or the empty entry card
   *  (store-compliance.md rule 6). */
  const otherLine = () => (otherOn ? t('code.otherApps') : '');
  /** The card button to westerweel.work's page about the code, behind the gate: the website, the apps with 'app-code-link'
   *  (#540); else null. */
  const otherButton = () =>
    otherOn && pageOut
      ? [
          t('code.otherAppsMore'),
          'big secondary',
          () =>
            askParent(() => {
              hideOverlay();
              openPage();
            }),
        ]
      : null;

  /** The line about devices, shown wherever a code is (Mark: "daar moeten we duidelijk over zijn"): a Bazibo code (or
   *  one whose home the server did not name) 10 devices in Bazibo and 3 per app in our other apps; a code from
   *  another app of ours only how many devices it has here. */
  function line(c = null) {
    if (!forgetOn) return '';
    const k = about(c);
    if (!k?.home || k.home === APP_ID) return t('code.devicesLine');
    return t('code.devicesLineOther', { home: appName(k.home), limit: k.limit ?? OTHER_APP_LIMIT });
  }
  /** The line on the empty code entry card: in the apps only the neutral half (no other app, no website, before a code is
   *  there); on the website the whole line. */
  const entryLine = () => (!forgetOn ? '' : inApp ? t('code.devicesNeutral') : t('code.devicesLine'));
  const countLine = (c) => {
    const k = about(c);
    return k && Number.isInteger(k.devices) && k.devices >= 1 ? t('devices.count', { n: k.devices, limit: k.limit }) : '';
  };
  const join = (...parts) => parts.filter(Boolean).join(' ');

  /** What the server said about `code`: its count ({ devices, limit }) and its home app, when it sent them. */
  function setCount(c, codeOf) {
    if (!c || typeof codeOf !== 'string' || !codeOf) return;
    const next = known?.code === codeOf ? { ...known } : { code: codeOf };
    if (Number.isInteger(c.devices) && Number.isInteger(c.limit)) Object.assign(next, { devices: c.devices, limit: c.limit });
    if (typeof c.home === 'string' && c.home) next.home = c.home;
    known = next;
  }

  // ---------- Mijn code ----------

  /** Behind the gate: the code kept on this device ('code-andere-apps'), else the store purchase's code from the issuer
   *  ('app-code-ophalen'), else (a store purchase, no code) the honest card: no code, "Aankoop herstellen" on another
   *  device with the same store account, or mail us (plain text; no link, price or other way to buy). */
  function myCode() {
    const c = keptOpen();
    if (c) return showCode(c, { kept: true });
    if (claims()) return fetchMine();
    if (otherOn && owned() && storeOwned()) {
      return showOverlay({ title: t('myCode.tile'), text: t('myCode.store'), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
    }
    hideOverlay();
  }

  // ---------- the code of the store purchase ----------

  async function fetchMine() {
    showOverlay({ title: t('busy.title'), text: t('myCode.busy'), buttons: [] });
    let proof = null;
    try {
      proof = native()?.proof?.() || null;
    } catch {
      proof = null;
    }
    const r = await claimCode(proof, {
      ...net,
      check: async (c) => {
        const v = await verify(c);
        return v.ok || v.reason === 'unsupported'; // an older WebView cannot check the signature: the shape was checked
      },
    });
    if (!r.ok) {
      const key = r.reason === 'refunded' ? 'myCode.refunded' : r.reason === 'not-paid' || r.reason === 'no-purchase' ? 'myCode.notPaid' : 'myCode.later';
      showOverlay({ title: t('code.problem'), text: t(key), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
      return r;
    }
    if (r.home) setCount({ home: r.home }, r.code);
    showCode(r.code);
    return r;
  }

  /** The code, selectable, with a copy button; shown only (the store purchase stays this device's own). `kept`: the code
   *  kept on this device ("Mijn code"): its own text, and on the website also "Zie welke apps" (otherButton). */
  function showCode(value, { kept: isKept = false } = {}) {
    let input = null;
    const copy = async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(value);
        copied = true;
      } catch {
        input?.focus();
        input?.select();
      }
      // only while this card still shows (a parent may have closed it before the clipboard answered)
      if (input?.isConnected !== false && input?.value === value) $('#ov-note').textContent = t(copied ? 'myCode.copied' : 'myCode.copyHand');
    };
    input = showOverlay({
      title: t('myCode.shownTitle'),
      text: t(isKept ? 'myCode.keptText' : 'myCode.shown'),
      note: join(line(value), otherLine()),
      field: { label: t('appCode.label'), kind: 'code', onEnter: copy },
      buttons: [[t('myCode.copy'), 'big primary', copy], isKept ? otherButton() : null, [t('common.ok'), 'big secondary', hideOverlay]].filter(Boolean),
    });
    if (input) {
      input.value = value;
      input.readOnly = true;
      input.classList.add('code-shown');
    }
  }

  // ---------- the devices of a code ----------

  function devicesCard() {
    const c = kept()?.code;
    if (!c) return hideOverlay();
    showOverlay({
      title: t('devices.title'),
      text: join(line(c), countLine(c), otherLine()),
      note: t('devices.explain'),
      buttons: [
        [t('devices.others'), 'big primary', () => forget('others', c)],
        [t('devices.this'), 'big secondary', () => confirmThis(c)],
        [t('common.cancel'), 'big secondary', hideOverlay],
      ],
    });
  }

  function confirmThis(c) {
    showOverlay({
      title: t('devices.this'),
      text: t('devices.thisConfirm'),
      buttons: [
        [t('devices.thisYes'), 'big primary', () => forget('this', c)],
        [t('common.cancel'), 'big secondary', hideOverlay],
      ],
    });
  }

  /** Forget devices of `c`. `then`: what happens after a good answer instead of the done card (the limit message:
   *  enter the code again, which now counts this device). */
  async function forget(scope, c, then = null) {
    showOverlay({ title: t('busy.title'), text: t('devices.busy'), buttons: [] });
    const r = await forgetDevices(c, device(), scope, { app: APP_ID, ...net });
    if (r.count) setCount(r.count, c);
    const ok = r.result === 'ok' || (scope === 'this' && r.result === 'unknown');
    if (scope === 'this' && (ok || r.result === 'revoked')) {
      // the parent asked to forget this device: the code comes off it (also when the server says it was revoked)
      if (known?.code === c) known = null;
      if (kept()?.code === c) code()?.drop?.();
    } else if (ok) {
      code()?.counted?.(c);
    }
    afterChange();
    if (ok && then) return then();
    if (ok) {
      showOverlay({
        title: t('devices.title'),
        text: scope === 'this' ? t('devices.thisDone') : join(t('devices.othersDone'), countLine(c)),
        buttons: [[t('common.ok'), 'big primary', hideOverlay]],
      });
      return r;
    }
    showOverlay({ title: t('code.problem'), text: t(r.result === 'revoked' ? 'code.revoked' : 'devices.later'), buttons: [[t('common.ok'), 'big primary', hideOverlay]] });
    return r;
  }

  /**
   * The "used on 10 devices" message (a 409 at entry, or at the late count): it offers to forget the other devices
   * of this code, then `retry()` enters it again. `gate`: ask a grown-up first (the mail's link and the late count
   * came without the gate).
   */
  function limitCard(c, retry, { gate = false } = {}) {
    const go = () => forget('others', c, retry);
    showOverlay({
      title: t('code.problem'),
      text: join(t('devices.limit', { limit: about(c)?.limit ?? DEVICE_LIMIT }), line(c)),
      buttons: [
        [t('devices.others'), 'big primary', gate ? () => askParent(go) : go],
        [t('common.cancel'), 'big secondary', hideOverlay],
      ],
    });
  }

  render();
  return { render, setCount, limitCard, line, entryLine, otherLine, otherButton, forget, fetchMine, myCode, canForget: () => forgetOn && canForget() };
}
