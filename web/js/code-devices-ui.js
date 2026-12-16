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
 *   fetchFn                    for the tests only
 * Returns { render, setCount, limitCard(code, retry, { gate }), line(), forget(scope, code, then), fetchMine(), canForget() }.
 */
export function setupCodeDevices(deps) {
  const { $, t, askParent, showOverlay, hideOverlay, tap, starting, claimOn, forgetOn, native, code, kept, canForget, device, verify, afterChange = () => {}, fetchFn } = deps;
  let count = null; // the server's last { devices, limit } this session (never stored)
  let home = null; // the code's home app as the server last said ('bazibo', 'zirabo', ...; unknown: Bazibo's wording)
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
    text.textContent = line();
    mine.textContent = t('myCode.get');
    devices.textContent = t('devices.open');
    mine.hidden = !showMine();
    devices.hidden = !showDevices();
    block.hidden = mine.hidden && devices.hidden;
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
  function line() {
    if (!forgetOn) return '';
    if (!home || home === APP_ID) return t('code.devicesLine');
    return t('code.devicesLineOther', { home: appName(home), limit: count?.limit ?? OTHER_APP_LIMIT });
  }
  const countLine = () => (count && count.devices >= 1 ? t('devices.count', { n: count.devices, limit: count.limit }) : '');
  const join = (...parts) => parts.filter(Boolean).join(' ');

  function setCount(c) {
    if (c && Number.isInteger(c.devices) && Number.isInteger(c.limit)) count = { devices: c.devices, limit: c.limit };
    if (typeof c?.home === 'string' && c.home) home = c.home;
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
    if (r.home) home = r.home;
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
      $('#ov-note').textContent = t(copied ? 'myCode.copied' : 'myCode.copyHand');
    };
    input = showOverlay({
      title: t('myCode.shownTitle'),
      text: t('myCode.shown'),
      note: line(),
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
      text: join(line(), countLine()),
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
    if (r.count) setCount(r.count);
    const ok = r.result === 'ok' || (scope === 'this' && r.result === 'unknown');
    if (ok && scope === 'this') {
      count = null;
      home = null;
      code()?.drop?.();
    } else if (ok) {
      code()?.counted?.();
    }
    afterChange();
    if (ok && then) return then();
    if (ok) {
      showOverlay({
        title: t('devices.title'),
        text: scope === 'this' ? t('devices.thisDone') : join(t('devices.othersDone'), countLine()),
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
      text: join(t('devices.limit', { limit: count?.limit ?? DEVICE_LIMIT }), line()),
      buttons: [
        [t('devices.others'), 'big primary', gate ? () => askParent(go) : go],
        [t('common.cancel'), 'big secondary', hideOverlay],
      ],
    });
  }

  render();
  return { render, setCount, limitCard, line, forget, fetchMine, canForget: () => forgetOn && canForget() };
}
