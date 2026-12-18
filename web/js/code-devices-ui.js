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
 *   fetchFn                    for the tests only
 * Returns { render, setCount(count, code), limitCard(code, retry, { gate }), line(code), entryLine(), forget(scope, code, then), fetchMine(),
 *   canForget() }.
 */
export function setupCodeDevices(deps) {
  const { $, t, askParent, showOverlay, hideOverlay, tap, starting, claimOn, forgetOn, native, code, kept, canForget, device, verify, afterChange = () => {}, fetchFn, inApp = false } = deps;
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
  block.append(head, text, mine, devices);
  ($('#setting-parents') || $('#btn-about').closest('.setting')).after(block);

  const showMine = () => claimOn && !!native()?.ownedByStore?.();
  const showDevices = () => forgetOn && !!kept()?.code && canForget();

  function render() {
    head.textContent = t('myCode.title');
    const c = kept()?.code;
    text.textContent = c ? line(c) : '';
    mine.textContent = t('myCode.get');
    devices.textContent = t('devices.open');
    mine.hidden = !showMine();
    devices.hidden = !showDevices();
    block.hidden = mine.hidden && devices.hidden;
    // acceptance only (release.js): the red marks, while these flags are 'test'
    markTest(mine, 'app-code-ophalen');
    markTest(devices, 'apparaten-vergeten');
    markTest(text, text.textContent && 'apparaten-vergeten');
  }

  mine.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => fetchMine());
  });
  devices.addEventListener('click', () => {
    if (starting()) return;
    tap();
    askParent(() => devicesCard());
  });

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

  /** The code, selectable, with a copy button; shown only (the store purchase stays this device's own). */
  function showCode(value) {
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
      text: t('myCode.shown'),
      note: line(value),
      field: { label: t('appCode.label'), kind: 'code', onEnter: copy },
      buttons: [
        [t('myCode.copy'), 'big primary', copy],
        [t('common.ok'), 'big secondary', hideOverlay],
      ],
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
      text: join(line(c), countLine(c)),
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
  return { render, setCount, limitCard, line, entryLine, forget, fetchMine, canForget: () => forgetOn && canForget() };
}
