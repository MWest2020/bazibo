// Afval sorteren's drawings, all ours, in code (no ids, url(#), styles or text in any drawing): every
// thing to sort, the bins (wheelie bins in the common Dutch colours with a sign on the front, the
// bottle bank, the shop's collection box), and the home tile. The bins are told apart by their
// sign as well as their colour, so colour-blind children and children who do not read can sort.
import { BINS, BINS_DE } from './items.js';
import { isOn } from '../../js/release.js';

const INK = '#28245c';
const S = (body) => `<svg viewBox="0 0 64 64" aria-hidden="true">${body}</svg>`;

/** Every thing to sort (viewBox 0 0 64 64). */
export const ITEM_ART = Object.freeze({
  banaan: `<path d="M32 30C22 34 12 46 10 56l6 2c3-9 10-18 18-22z" fill="#f7d34a" stroke="#a6801a" stroke-width="2.5" stroke-linejoin="round"/><path d="M34 30c4 8 4 19 0 28l6 1c3-10 2-21-3-30z" fill="#f2c93a" stroke="#a6801a" stroke-width="2.5" stroke-linejoin="round"/><path d="M36 28c8 4 15 12 18 22l-6 2c-3-8-8-15-14-19z" fill="#f7d34a" stroke="#a6801a" stroke-width="2.5" stroke-linejoin="round"/><path d="M30 18c1-6 6-8 6-8l2 3s-4 3-3 8z" fill="#6b4a1a"/><ellipse cx="34" cy="26" rx="6" ry="5" fill="#fbe7a1" stroke="#a6801a" stroke-width="2"/>`,
  klokhuis: `<path d="M32 12c4-6 9-6 9-6M32 12v4" fill="none" stroke="#6b4a1a" stroke-width="3" stroke-linecap="round"/><path d="M20 16c6-2 18-2 24 0-3 6-6 8-6 16s3 10 6 16c-6 2-18 2-24 0 3-6 6-8 6-16s-3-10-6-16z" fill="#fbf0c8" stroke="#a6801a" stroke-width="2.5" stroke-linejoin="round"/><path d="M19 16c8-5 18-5 26 0" fill="none" stroke="#d64545" stroke-width="5" stroke-linecap="round"/><path d="M19 48c8 5 18 5 26 0" fill="none" stroke="#d64545" stroke-width="5" stroke-linecap="round"/><ellipse cx="29" cy="30" rx="2" ry="3.5" fill="#5a3a14"/><ellipse cx="35" cy="34" rx="2" ry="3.5" fill="#5a3a14"/>`,
  bladeren: `<path d="M12 46C10 28 24 14 44 12c0 20-12 34-32 34z" fill="#e0882c" stroke="#9a5514" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 46L38 20" stroke="#9a5514" stroke-width="2"/><path d="M26 56c2-14 14-22 30-22-2 14-14 22-30 22z" fill="#7cb342" stroke="#3f6b1a" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 56l22-16" stroke="#3f6b1a" stroke-width="2"/>`,
  bloemen: `<path d="M22 60V34M34 60V30M44 60V38" stroke="#3f8a3a" stroke-width="3" stroke-linecap="round"/><path d="M22 34q-8 2-10-6M34 30q8-2 10 4M44 38q6 0 8 6" fill="none" stroke="#3f8a3a" stroke-width="2.5"/><circle cx="12" cy="26" r="7" fill="#c98bb4" stroke="#7a4466" stroke-width="2"/><circle cx="44" cy="34" r="7" fill="#d6a85a" stroke="#8a6020" stroke-width="2"/><circle cx="52" cy="44" r="6" fill="#c98bb4" stroke="#7a4466" stroke-width="2"/>`,
  eierschalen: `<path d="M8 40c0-12 8-22 14-22s12 10 12 20l-4-3-4 4-4-4-4 4-4-3z" fill="#f3e3c6" stroke="#9a7a4a" stroke-width="2.5" stroke-linejoin="round" transform="rotate(-18 20 30)"/><path d="M30 44c0 10 6 14 14 14s14-4 14-14l-4 3-4-4-4 4-4-4-4 4z" fill="#f3e3c6" stroke="#9a7a4a" stroke-width="2.5" stroke-linejoin="round"/>`,
  schillen: `<path d="M8 20c10-6 18 6 28 0s16 4 20 0" fill="none" stroke="#9a6a3a" stroke-width="7" stroke-linecap="round"/><path d="M10 36c8 6 16-6 26 0s14-2 18 4" fill="none" stroke="#b98250" stroke-width="7" stroke-linecap="round"/><path d="M14 52c8-4 14 4 22 0s12 0 16-2" fill="none" stroke="#9a6a3a" stroke-width="7" stroke-linecap="round"/><path d="M8 20c10-6 18 6 28 0s16 4 20 0M10 36c8 6 16-6 26 0s14-2 18 4M14 52c8-4 14 4 22 0s12 0 16-2" fill="none" stroke="#f1dcb2" stroke-width="2.5" stroke-linecap="round"/>`,
  theezakje: `<path d="M32 4v20" stroke="${INK}" stroke-width="1.5"/><rect x="24" y="2" width="16" height="10" rx="2" fill="#ffd166" stroke="#b47f00" stroke-width="2"/><path d="M18 24h28l2 30a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4z" fill="#efe3c6" stroke="#9a7a4a" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 36h20M22 44h20" stroke="#8a5a2a" stroke-width="5" stroke-linecap="round" opacity="0.5"/>`,
  korst: `<path d="M10 40c0-14 10-24 22-24s22 10 22 24v8a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="#d79a4e" stroke="#8a5a1a" stroke-width="2.5"/><path d="M16 40c0-10 7-17 16-17s16 7 16 17v6H16z" fill="#f3dcae"/><circle cx="26" cy="36" r="2" fill="#d79a4e"/><circle cx="36" cy="40" r="2" fill="#d79a4e"/>`,
  krant: `<path d="M8 14h40v38a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#f4f1ea" stroke="#6f6a7a" stroke-width="2.5"/><path d="M48 22h8v30a4 4 0 0 1-8 0" fill="#e2ddd0" stroke="#6f6a7a" stroke-width="2.5"/><rect x="13" y="19" width="30" height="7" fill="#6f6a7a"/><rect x="13" y="30" width="13" height="12" fill="#b9b3c6"/><path d="M30 31h13M30 36h13M30 41h13M13 47h30" stroke="#8a859a" stroke-width="2.5"/>`,
  doos: `<path d="M8 24l24-10 24 10v26L32 60 8 50z" fill="#c8915a" stroke="#7a5228" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 24l24 10 24-10M32 34v26" fill="none" stroke="#7a5228" stroke-width="2.5"/><path d="M8 24l-4 8 24 10 4-8M56 24l4 8-24 10-4-8" fill="#dba872" stroke="#7a5228" stroke-width="2.5" stroke-linejoin="round"/>`,
  tekening: `<rect x="10" y="8" width="44" height="50" rx="3" fill="#fff" stroke="#8a859a" stroke-width="2.5" transform="rotate(-6 32 33)"/><circle cx="24" cy="24" r="7" fill="#ffd166" stroke="#e0a400" stroke-width="2"/><path d="M24 12v-2M24 38v-2M12 24h-2M38 24h-2" stroke="#e0a400" stroke-width="2.5" stroke-linecap="round"/><path d="M14 50l10-12 8 8 6-6 12 10" fill="none" stroke="#3f9a4a" stroke-width="3" stroke-linejoin="round"/>`,
  eierdoos: `<path d="M6 30h52l-4 18H10z" fill="#b9b4a8" stroke="#6f6a5e" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 30c0-6 6-6 8 0 0-6 6-6 8 0 0-6 6-6 8 0 0-6 6-6 8 0 0-6 6-6 8 0" fill="none" stroke="#6f6a5e" stroke-width="2.5"/><path d="M6 30L12 16h40l6 14" fill="#cdc8bc" stroke="#6f6a5e" stroke-width="2.5" stroke-linejoin="round"/>`,
  wcrol: `<path d="M20 10h24v44H20z" fill="#c8915a"/><ellipse cx="32" cy="10" rx="12" ry="5" fill="#a87440" stroke="#7a5228" stroke-width="2.5"/><path d="M20 10v44M44 10v44" stroke="#7a5228" stroke-width="2.5"/><ellipse cx="32" cy="54" rx="12" ry="5" fill="#c8915a" stroke="#7a5228" stroke-width="2.5"/><path d="M20 20l24 14M20 36l24 14" stroke="#a87440" stroke-width="2"/><ellipse cx="32" cy="10" rx="7" ry="2.5" fill="#5a3a18"/>`,
  pizzadoos: `<path d="M6 30l26-12 26 12-26 12z" fill="#efe6d4" stroke="#8a7a5a" stroke-width="2.5" stroke-linejoin="round"/><path d="M6 30v10l26 12 26-12V30" fill="#e2d6bc" stroke="#8a7a5a" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 42v10" stroke="#8a7a5a" stroke-width="2.5"/><path d="M24 30l8-8 8 8z" fill="#f0a94a" stroke="#b06a1a" stroke-width="2" stroke-linejoin="round"/><circle cx="31" cy="27" r="1.6" fill="#d64545"/>`,
  envelop: `<rect x="6" y="16" width="52" height="34" rx="3" fill="#f6efe0" stroke="#8a7a5a" stroke-width="2.5"/><path d="M6 18l26 18 26-18" fill="none" stroke="#8a7a5a" stroke-width="2.5" stroke-linejoin="round"/><rect x="12" y="36" width="22" height="9" rx="1.5" fill="#d7eef8" stroke="#8a7a5a" stroke-width="2"/>`,
  shampoo: `<rect x="26" y="4" width="12" height="8" rx="2" fill="#6f5fd8" stroke="#3e2f9a" stroke-width="2"/><path d="M22 12h20l4 8v34a6 6 0 0 1-6 6H24a6 6 0 0 1-6-6V20z" fill="#9fdcf2" stroke="#2a7bb0" stroke-width="2.5" stroke-linejoin="round"/><circle cx="32" cy="36" r="8" fill="#fff" opacity="0.8"/><path d="M28 36q4-6 8 0" fill="none" stroke="#2a7bb0" stroke-width="2"/>`,
  yoghurt: `<path d="M14 14h36l-5 42H19z" fill="#fff" stroke="#8a859a" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 10h40v6H12z" fill="#c9cdd6" stroke="#8a859a" stroke-width="2.5"/><path d="M17 30h30l-2 14H19z" fill="#f4a0b6"/><circle cx="32" cy="37" r="4" fill="#d6455f"/>`,
  melkpak: `<path d="M18 18h28v40H18z" fill="#fff" stroke="#2a7bb0" stroke-width="2.5"/><path d="M18 18l6-10h16l6 10" fill="#eaf4fb" stroke="#2a7bb0" stroke-width="2.5" stroke-linejoin="round"/><path d="M24 8h16v-3H24z" fill="#2a7bb0"/><path d="M18 40c6-4 10 4 16 0s8 2 12 0v18H18z" fill="#3a8fd0"/><path d="M26 30h12" stroke="#2a7bb0" stroke-width="2.5" stroke-linecap="round"/>`,
  blik: `<path d="M14 14h36v38H14z" fill="#c9ced8"/><ellipse cx="32" cy="14" rx="18" ry="5" fill="#e4e7ee" stroke="#6f7686" stroke-width="2.5"/><path d="M14 14v38M50 14v38" stroke="#6f7686" stroke-width="2.5"/><ellipse cx="32" cy="52" rx="18" ry="5" fill="#c9ced8" stroke="#6f7686" stroke-width="2.5"/><path d="M14 24h36v18H14z" fill="#e05a4a"/><circle cx="32" cy="33" r="6" fill="#ffd166"/>`,
  chips: `<path d="M14 8h36l-2 6 2 6-2 24 2 6-2 6H14l2-6-2-6 2-24-2-6 2-6z" fill="#f0c04a" stroke="#a6801a" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="32" cy="32" rx="10" ry="8" fill="#fbe7a1" stroke="#a6801a" stroke-width="2"/><path d="M26 32q6-6 12 0" fill="none" stroke="#c98a00" stroke-width="2"/><path d="M14 14h36M14 50h36" stroke="#a6801a" stroke-width="2" opacity="0.6"/>`,
  bakje: `<path d="M6 26h52l-6 22H12z" fill="#d6dae2" stroke="#6f7686" stroke-width="2.5" stroke-linejoin="round"/><path d="M4 24h56v4H4z" fill="#e8ebf0" stroke="#6f7686" stroke-width="2.5"/><path d="M16 32l4 12M26 32l2 12M38 32l-2 12M48 32l-4 12" stroke="#a7adb9" stroke-width="2"/>`,
  jampot: `<rect x="16" y="6" width="32" height="10" rx="3" fill="#e05a4a" stroke="#9a2e22" stroke-width="2.5"/><path d="M14 18h36v34a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" fill="#d7eef0" stroke="#5a8a90" stroke-width="2.5"/><path d="M20 24v26" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.8"/>`,
  fles: `<path d="M27 4h10v6h-10z" fill="#8a6a45" stroke="#5a3e1e" stroke-width="2"/><path d="M27 10h10v8l6 8v30a4 4 0 0 1-4 4H25a4 4 0 0 1-4-4V26l6-8z" fill="#7fbf9a" stroke="#2f6f4a" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 30v22" stroke="#e6f5ec" stroke-width="3.5" stroke-linecap="round" opacity="0.8"/>`,
  potje: `<rect x="20" y="12" width="24" height="8" rx="2.5" fill="#f0c04a" stroke="#a6801a" stroke-width="2.5"/><path d="M18 20h28l2 6v24a6 6 0 0 1-6 6H22a6 6 0 0 1-6-6V26z" fill="#e3f2f3" stroke="#5a8a90" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 28v20" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.8"/><circle cx="34" cy="38" r="6" fill="#ffd8a8"/>`,
  luier: `<path d="M8 18h48c-2 18-10 30-24 30S10 36 8 18z" fill="#fff" stroke="#8a859a" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 18h10v8H8zM46 18h10v8H46z" fill="#9fdcf2" stroke="#8a859a" stroke-width="2"/><path d="M22 34q10 6 20 0" fill="none" stroke="#c9cdd6" stroke-width="2.5"/>`,
  kauwgom: `<path d="M14 38c-4-10 8-18 18-14 8-8 22 0 18 10 6 8-4 18-14 14-8 8-24 2-22-10z" fill="#f4a0c6" stroke="#b0507e" stroke-width="2.5" stroke-linejoin="round"/><circle cx="26" cy="34" r="2" fill="#b0507e"/><circle cx="38" cy="38" r="2" fill="#b0507e"/>`,
  drinkglas: `<path d="M16 8h32l-4 48H20z" fill="#e8f4f6" stroke="#5a8a90" stroke-width="2.5" stroke-linejoin="round"/><path d="M30 8l-4 12 8 6-6 10 6 8" fill="none" stroke="#5a8a90" stroke-width="2"/><path d="M42 20l8-4M44 30l8 2" stroke="#5a8a90" stroke-width="2" stroke-linecap="round"/><path d="M50 14l6-2-2 6z" fill="#e8f4f6" stroke="#5a8a90" stroke-width="1.5"/>`,
  piepschuim: `<path d="M8 26l24-10 24 10-24 10z" fill="#fff" stroke="#8a859a" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 26v16l24 10 24-10V26" fill="#f2f2f6" stroke="#8a859a" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 36v16" stroke="#8a859a" stroke-width="2.5"/><g fill="#d5d5de"><circle cx="18" cy="38" r="1.6"/><circle cx="24" cy="44" r="1.6"/><circle cx="40" cy="42" r="1.6"/><circle cx="46" cy="36" r="1.6"/><circle cx="30" cy="24" r="1.6"/></g>`,
  stofzak: `<path d="M14 12h36l4 40a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6z" fill="#d9d0c2" stroke="#8a7a5a" stroke-width="2.5" stroke-linejoin="round"/><rect x="22" y="6" width="20" height="12" rx="3" fill="#8a859a" stroke="#5a5568" stroke-width="2"/><circle cx="32" cy="12" r="3.5" fill="#28245c"/><path d="M18 34q6 4 12 0t12 0 8 2" fill="none" stroke="#a89a82" stroke-width="2.5"/>`,
  netje: `<path d="M16 14c10 2 22 2 32 0l-4 40c-8 4-16 4-24 0z" fill="#f08a2c" opacity="0.35"/><path d="M16 14c10 2 22 2 32 0l-4 40c-8 4-16 4-24 0z" fill="none" stroke="#c0601a" stroke-width="2.5" stroke-linejoin="round"/><path d="M18 22l26 20M22 14l20 40M20 38l26-20M18 30l18 24M42 14L24 54M16 46l28-26" stroke="#e0782a" stroke-width="2"/><path d="M28 8l4 6 4-6" fill="none" stroke="#c0601a" stroke-width="2.5"/>`,
  batterij: `<rect x="18" y="14" width="28" height="42" rx="4" fill="#4a4f5c" stroke="#28245c" stroke-width="2.5"/><rect x="26" y="8" width="12" height="6" rx="1.5" fill="#c9ced8" stroke="#28245c" stroke-width="2"/><rect x="18" y="14" width="28" height="12" rx="4" fill="#f0c04a"/><path d="M28 36h8M32 32v8M28 48h8" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
  zaklamp: `<path d="M8 24h26l10-8v32l-10-8H8a4 4 0 0 1-4-4v-8a4 4 0 0 1 4-4z" fill="#3a78c9" stroke="#22508f" stroke-width="2.5" stroke-linejoin="round"/><path d="M44 16h6v32h-6z" fill="#e3f2f3" stroke="#22508f" stroke-width="2.5"/><path d="M50 18l-4 10 4 6-4 10" fill="none" stroke="#5a8a90" stroke-width="2"/><rect x="14" y="28" width="8" height="8" rx="2" fill="#ffd166"/>`,
  telefoon: `<rect x="18" y="4" width="28" height="56" rx="6" fill="#4a4f5c" stroke="#28245c" stroke-width="2.5"/><rect x="21" y="10" width="22" height="38" rx="2" fill="#9fb4c8"/><path d="M24 14l16 30M38 14l-12 20" stroke="#dfe8f0" stroke-width="2"/><circle cx="32" cy="54" r="3" fill="#c9ced8"/>`,
  // more for 3-5 (Mark's playtest, 5 Dec 2026; release flag afval-meer)
  sinaasappel: `<path d="M6 30h40c0 14-9 24-20 24S6 44 6 30z" fill="#f59a23" stroke="#b8650a" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="26" cy="30" rx="20" ry="6" fill="#fde3b8" stroke="#b8650a" stroke-width="2.5"/><g fill="#d9780f"><circle cx="16" cy="42" r="1.3"/><circle cx="24" cy="46" r="1.3"/><circle cx="34" cy="44" r="1.3"/><circle cx="28" cy="40" r="1.3"/></g><path d="M44 18c8-6 16 2 10 8s-14 0-8-4c4-2 6 2 4 3" fill="none" stroke="#b8650a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 18c8-6 16 2 10 8s-14 0-8-4c4-2 6 2 4 3" fill="none" stroke="#f59a23" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
  meloen: `<path d="M6 22a26 26 0 0 0 52 0z" fill="#3f9a4a" stroke="#256b2f" stroke-width="2.5" stroke-linejoin="round"/><path d="M11 22a21 21 0 0 0 42 0z" fill="#d9f0b8"/><path d="M13 22h38a19 19 0 0 1-2.5 8h-33A19 19 0 0 1 13 22z" fill="#f06a6a"/><path d="M6 22h52" stroke="#256b2f" stroke-width="2.5" stroke-linecap="round"/><g fill="#28245c"><ellipse cx="20" cy="25" rx="1.2" ry="1.8"/><ellipse cx="29" cy="27" rx="1.2" ry="1.8"/><ellipse cx="37" cy="25" rx="1.2" ry="1.8"/><ellipse cx="45" cy="26" rx="1.2" ry="1.8"/></g><path d="M18 38q2 3 0 6M32 42v6M46 38q-2 3 0 6" fill="none" stroke="#256b2f" stroke-width="2" stroke-linecap="round"/>`,
  wortel: `<path d="M30 20c-4-8-10-12-16-12 2 6 8 10 14 13M33 20c0-8 2-14 6-16 2 6 0 12-3 16M35 21c4-6 10-8 16-7-2 5-8 8-14 9" fill="#7cb342" stroke="#3f6b1a" stroke-width="2.5" stroke-linejoin="round"/><path d="M22 24c4-4 18-4 22 0 2 4-6 26-10 34-2 2-3 2-4 0-4-8-10-30-8-34z" fill="#f08a2c" stroke="#b45d10" stroke-width="2.5" stroke-linejoin="round"/><path d="M26 32h6M34 40h-6M30 48h4" stroke="#b45d10" stroke-width="2" stroke-linecap="round"/>`,
  gras: `<path d="M4 56c4-14 14-20 28-20s24 6 28 20z" fill="#7cb342" stroke="#3f6b1a" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 46l-2-10M20 42l1-12M28 38l-3-12M36 38l2-13M44 42l4-11M50 47l5-8" fill="none" stroke="#3f6b1a" stroke-width="2.5" stroke-linecap="round"/><path d="M16 52l3-6M26 50l1-6M36 50l-1-6M46 52l-3-6" fill="none" stroke="#a5d46a" stroke-width="2.5" stroke-linecap="round"/>`,
  cornflakes: `<path d="M48 8l8 5v46l-8-5z" fill="#d9a52e" stroke="#a6801a" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 8l8-4h34l-8 4z" fill="#f7d34a" stroke="#a6801a" stroke-width="2.5" stroke-linejoin="round"/><rect x="14" y="8" width="34" height="50" rx="2" fill="#f0c04a" stroke="#a6801a" stroke-width="2.5"/><rect x="18" y="13" width="26" height="8" rx="2" fill="#d64545"/><path d="M20 38h22a11 11 0 0 1-22 0z" fill="#fff" stroke="#3a78c9" stroke-width="2.5" stroke-linejoin="round"/><g fill="#e0a43a" stroke="#a6801a" stroke-width="1.2"><ellipse cx="26" cy="35" rx="3.5" ry="2.5"/><ellipse cx="33" cy="33" rx="3.5" ry="2.5"/><ellipse cx="38" cy="36" rx="3" ry="2.2"/></g>`,
  papierzak: `<path d="M14 20h36l4 38H10z" fill="#c8915a" stroke="#7a5228" stroke-width="2.5" stroke-linejoin="round"/><path d="M14 20l-2-8h40l-2 8" fill="#dba872" stroke="#7a5228" stroke-width="2.5" stroke-linejoin="round"/><path d="M12 12l4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4" fill="none" stroke="#7a5228" stroke-width="2" stroke-linejoin="round"/><path d="M20 26v26M44 26v26" stroke="#a87440" stroke-width="2" opacity="0.7"/>`,
  tijdschrift: `<path d="M14 10h36v46H14z" fill="#e2ddd0" stroke="#6f6a7a" stroke-width="2.5" transform="rotate(5 32 33)"/><rect x="10" y="8" width="38" height="48" rx="2" fill="#fff" stroke="#6f6a7a" stroke-width="2.5"/><rect x="14" y="12" width="30" height="8" fill="#c8508a"/><path d="M14 46l9-12 7 7 5-5 9 10z" fill="#7cb342"/><circle cx="36" cy="28" r="5" fill="#ffd166"/><path d="M14 51h22" stroke="#8a859a" stroke-width="2.5" stroke-linecap="round"/>`,
  appelmoes: `<rect x="14" y="12" width="36" height="9" rx="3" fill="#c9ced8" stroke="#6f7686" stroke-width="2.5"/><path d="M12 22h40v30a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6z" fill="#e3f2f3" stroke="#5a8a90" stroke-width="2.5" stroke-linejoin="round"/><rect x="16" y="30" width="32" height="18" rx="2" fill="#fff6d8" stroke="#5a8a90" stroke-width="1.5"/><circle cx="32" cy="40" r="6" fill="#d64545"/><path d="M32 34v-3M32 33q4-3 6-1" fill="none" stroke="#3f8a3a" stroke-width="2" stroke-linecap="round"/><path d="M17 25v4" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>`,
  augurken: `<rect x="20" y="4" width="24" height="9" rx="3" fill="#3f9a4a" stroke="#256b2f" stroke-width="2.5"/><path d="M18 14h28l2 6v36a5 5 0 0 1-5 5H21a5 5 0 0 1-5-5V20z" fill="#e3f2f3" stroke="#5a8a90" stroke-width="2.5" stroke-linejoin="round"/><rect x="20" y="28" width="24" height="20" rx="2" fill="#fff6d8" stroke="#5a8a90" stroke-width="1.5"/><path d="M26 42c0-6 6-10 12-9 1 6-6 11-12 9z" fill="#7cb342" stroke="#3f6b1a" stroke-width="1.8"/><circle cx="31" cy="39" r="0.9" fill="#3f6b1a"/><circle cx="35" cy="37" r="0.9" fill="#3f6b1a"/><path d="M21 18v8" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity="0.9"/>`,
  olie: `<path d="M28 2h8v6h-8z" fill="#3a3550" stroke="#28245c" stroke-width="2"/><path d="M28 8h8v10c4 3 6 6 6 10v28a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V28c0-4 2-7 6-10z" fill="#b9cf6a" stroke="#5f7a1e" stroke-width="2.5" stroke-linejoin="round"/><rect x="24" y="34" width="16" height="14" rx="2" fill="#fff6d8" stroke="#5f7a1e" stroke-width="1.5"/><ellipse cx="32" cy="41" rx="3.5" ry="4.5" fill="#556b2f"/><path d="M32 36q3-2 5 0" fill="none" stroke="#3f8a3a" stroke-width="1.6" stroke-linecap="round"/><path d="M26 28v4" stroke="#f3f8de" stroke-width="3" stroke-linecap="round" opacity="0.9"/>`,
});

// 'kunst-polish' (Mark's mail of 11 Dec 2026: "Iets meer refined images"): the cereal box's side leaned the other way
// than its top (the top's back corner hung in the air above it), one line of the net bag poked out of its side
const POLISHED = Object.freeze({
  cornflakes: ITEM_ART.cornflakes.replace('M48 8l8 5v46l-8-5z', 'M48 8l8-4v50l-8 4z'),
  netje: ITEM_ART.netje.replace('M16 46l28-26', 'M20 46l24-22'),
  // the sun's rays crossed the drawing's own border
  tekening: ITEM_ART.tekening.replace('M24 12v-2M24 38v-2M12 24h-2M38 24h-2', 'M24 14.5v-2M24 35.5v-2M14.5 24h-2M35.5 24h-2'),
});

export function itemSvg(id) {
  return S((isOn('kunst-polish') && POLISHED[id]) || ITEM_ART[id] || '');
}

// ---------- the bins ----------

const SIGN = {
  gft: `<path d="M-6 6C-8-4 0-10 8-10 8-2 2 6-6 6z" fill="#fff"/><path d="M-6 6L4-4" stroke="#256b2f" stroke-width="1.8"/>`,
  papier: `<rect x="-8" y="-9" width="16" height="18" rx="1.5" fill="#fff"/><path d="M-5-5h10M-5-1h10M-5 3h10" stroke="#22508f" stroke-width="1.8"/>`,
  pmd: `<path d="M-9-2h7v12h-7z" fill="#fff"/><rect x="-7.5" y="-6" width="4" height="4" fill="#fff"/><rect x="1" y="-5" width="9" height="14" rx="1.5" fill="#fff"/><path d="M1 0h9" stroke="#b45d10" stroke-width="1.8"/>`,
  glas: `<path d="M-3-10h6v4l3 4v12h-12V-2l3-4z" fill="#fff"/>`,
  rest: `<path d="M-9-2h18l-2 12h-14z" fill="#fff"/><path d="M-3-2q3-8 6 0" fill="none" stroke="#fff" stroke-width="2"/>`,
  winkel: `<rect x="-6" y="-6" width="12" height="16" rx="2" fill="#fff"/><rect x="-3" y="-9" width="6" height="3" fill="#fff"/><path d="M-1 0l-2 4h3l-1 4 4-6h-3l1-2z" fill="#963231"/>`,
};

// The German rule set's own signs: the Gelbe Tonne's packaging sign in dark ink (white on yellow is too
// faint), the Biotonne's leaf vein in its own brown.
const SIGN_DE = {
  gft: SIGN.gft.replace('#256b2f', '#5a3a1f'),
  pmd: SIGN.pmd.replaceAll('#fff', '#4a3b00').replace('#b45d10', '#f2c81f'),
};

/**
 * A bin (viewBox 0 0 80 92): a wheelie bin with a lid, the bottle bank with round holes, or the
 * shop's collection box with a battery sign; the sign on the front in white. `cls` on the lid lets
 * CSS open it (`af-lid`).
 */
export function binSvg(id, de = false) {
  const set = de ? BINS_DE : BINS;
  const b = set[id] || set.rest;
  // the German rule set (`afval-de`): the Biotonne brown, the Gelbe Tonne yellow with its sign in ink
  const own = de && SIGN_DE[id];
  const sign = `<g transform="translate(40 52) scale(1.25)">${own || SIGN[id] || ''}</g>`;
  if (id === 'glas') {
    return `<svg viewBox="0 0 80 92" aria-hidden="true"><path d="M8 88V40C8 20 22 8 40 8s32 12 32 32v48z" fill="${b.colour}" stroke="${b.dark}" stroke-width="3"/><circle cx="26" cy="28" r="6" fill="${b.dark}"/><circle cx="54" cy="28" r="6" fill="${b.dark}"/><g class="af-lid"></g>${sign}<path d="M4 88h72" stroke="${b.dark}" stroke-width="4" stroke-linecap="round"/></svg>`;
  }
  if (id === 'winkel') {
    return `<svg viewBox="0 0 80 92" aria-hidden="true"><path d="M10 30h60v54a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4z" fill="${b.colour}" stroke="${b.dark}" stroke-width="3"/><g class="af-lid"><path d="M6 22h68v10H6z" fill="#f7f1e3" stroke="${b.dark}" stroke-width="3"/><rect x="26" y="25" width="28" height="4" rx="2" fill="${b.dark}"/></g><path d="M6 14l8-8h52l8 8z" fill="#fff" stroke="${b.dark}" stroke-width="3" stroke-linejoin="round"/><path d="M14 6v8M26 6v8M40 6v8M54 6v8M66 6v8" stroke="${b.colour}" stroke-width="5"/>${sign}</svg>`;
  }
  return `<svg viewBox="0 0 80 92" aria-hidden="true"><path d="M12 22h56l-5 60a4 4 0 0 1-4 4H21a4 4 0 0 1-4-4z" fill="${b.colour}" stroke="${b.dark}" stroke-width="3" stroke-linejoin="round"/><path d="M20 30v46M60 30v46" stroke="${b.dark}" stroke-width="2" opacity="0.4"/><g class="af-lid"><path d="M8 14h64v9H8z" fill="${b.colour}" stroke="${b.dark}" stroke-width="3" stroke-linejoin="round"/><rect x="32" y="9" width="16" height="6" rx="2" fill="${b.dark}"/></g><circle cx="24" cy="87" r="4" fill="${INK}"/><circle cx="56" cy="87" r="4" fill="${INK}"/>${sign}</svg>`;
}

/** The how-to and menu picture: three bins with things going in. */
export function howSvg(de = false) {
  const bins = ['gft', 'papier', 'glas'].map((id, k) => `<g transform="translate(${10 + k * 76} 34) scale(0.78)">${binSvg(id, de).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`).join('');
  return `<svg viewBox="0 0 240 110" aria-hidden="true">${bins}<g transform="translate(22 0) scale(0.5)">${ITEM_ART.banaan}</g><g transform="translate(98 0) scale(0.5)">${ITEM_ART.krant}</g><g transform="translate(174 0) scale(0.5)">${ITEM_ART.jampot}</g></svg>`;
}

/** The home tile: a banana peel above the green bin, a jar beside it. */
export function tileSvg() {
  return `<svg class="af-tile-svg" viewBox="0 0 120 120" aria-hidden="true"><g transform="translate(8 26) scale(0.95)">${binSvg('gft').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g><g transform="translate(66 50) scale(0.62)">${binSvg('papier').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g><g transform="translate(24 0) scale(0.56)">${ITEM_ART.banaan}</g></svg>`;
}

// ---------- the happy flower (Mark's playtest, 1 Dec 2026: "iets van een blij diertje of blije bloem") ----------

export const FLOWER_STAGES = 6; // one more for every thing in a round that went into its bin
export const FLOWER_MOODS = Object.freeze(['happy', 'puzzled', 'party']);

/**
 * Bloempje, a flower of our own in a terracotta pot of compost (gft becomes compost: it grows from
 * it). It grows a stage for every thing that went into its bin: the stem gets longer, leaves come,
 * the petals open from a bud to a full flower. Its face: `happy` (a smile), `puzzled` (round eyes,
 * one brow up, a small "o"; never sad), `party` (eyes closed with joy, a big smile, sparkles) at the
 * end of a round. viewBox 12 6 76 112 (drawn on 0 0 100 120); no ids, url(#), styles or text.
 */
export function flowerSvg(stage = 0, mood = 'happy') {
  const k = Math.max(0, Math.min(FLOWER_STAGES, stage)) / FLOWER_STAGES;
  const top = 62 - 30 * k; // the flower's centre rises as the stem grows
  const r = 12 + 4 * k; // the centre (a face from the start)
  const petal = 8 + 10 * k; // the petals open
  let petals = '';
  for (let p = 0; p < 8; p++) {
    const a = (p * Math.PI) / 4;
    const x = 50 + Math.cos(a) * (r + petal * 0.55);
    const y = top + Math.sin(a) * (r + petal * 0.55);
    petals += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(petal * 0.62).toFixed(1)}" ry="${(petal * 0.42 + 2).toFixed(1)}" transform="rotate(${p * 45} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${p % 2 ? '#ff9ec4' : '#ffb3d1'}" stroke="#d9668f" stroke-width="2"/>`;
  }
  const leaves = [
    k >= 0.3 ? `<path d="M50 ${(top + 92) / 2 + 8}C38 ${(top + 92) / 2} 30 ${(top + 92) / 2 + 4} 26 ${(top + 92) / 2 + 12}C36 ${(top + 92) / 2 + 16} 44 ${(top + 92) / 2 + 14} 50 ${(top + 92) / 2 + 8}Z" fill="#7cc46a" stroke="#3f8a3a" stroke-width="2"/>` : '',
    k >= 0.6 ? `<path d="M50 ${(top + 92) / 2 - 2}C62 ${(top + 92) / 2 - 10} 70 ${(top + 92) / 2 - 6} 74 ${(top + 92) / 2 + 2}C64 ${(top + 92) / 2 + 6} 56 ${(top + 92) / 2 + 4} 50 ${(top + 92) / 2 - 2}Z" fill="#7cc46a" stroke="#3f8a3a" stroke-width="2"/>` : '',
  ].join('');
  const s = r / 12; // the face scales with the centre
  const ink = '#28245c';
  let face;
  if (mood === 'puzzled') {
    face = `<circle cx="${50 - 4.5 * s}" cy="${top - 1.5 * s}" r="${2.4 * s}" fill="${ink}"/><circle cx="${50 + 4.5 * s}" cy="${top - 1.5 * s}" r="${2.4 * s}" fill="${ink}"/>
<path d="M${50 + 2 * s} ${top - 6.5 * s}l${5 * s} ${-2 * s}" stroke="${ink}" stroke-width="${1.6 * s}" stroke-linecap="round"/><circle cx="${50}" cy="${top + 5 * s}" r="${1.8 * s}" fill="none" stroke="${ink}" stroke-width="${1.6 * s}"/>`;
  } else if (mood === 'party') {
    face = `<path d="M${50 - 7 * s} ${top - 1 * s}q${2.5 * s} ${-3 * s} ${5 * s} 0M${50 + 2 * s} ${top - 1 * s}q${2.5 * s} ${-3 * s} ${5 * s} 0" fill="none" stroke="${ink}" stroke-width="${1.6 * s}" stroke-linecap="round"/>
<path d="M${50 - 6 * s} ${top + 3 * s}Q${50} ${top + 11 * s} ${50 + 6 * s} ${top + 3 * s}Z" fill="${ink}"/>`;
  } else {
    face = `<circle cx="${50 - 4.5 * s}" cy="${top - 1.5 * s}" r="${2 * s}" fill="${ink}"/><circle cx="${50 + 4.5 * s}" cy="${top - 1.5 * s}" r="${2 * s}" fill="${ink}"/>
<path d="M${50 - 5 * s} ${top + 3.5 * s}Q${50} ${top + 8 * s} ${50 + 5 * s} ${top + 3.5 * s}" fill="none" stroke="${ink}" stroke-width="${1.6 * s}" stroke-linecap="round"/>`;
  }
  const cheeks = `<circle cx="${50 - 8 * s}" cy="${top + 3 * s}" r="${2 * s}" fill="#ff8fb1" opacity="0.7"/><circle cx="${50 + 8 * s}" cy="${top + 3 * s}" r="${2 * s}" fill="#ff8fb1" opacity="0.7"/>`;
  const sparkles =
    mood === 'party'
      ? `<g class="af-sparkles">${[[20, 20], [80, 24], [22, 60], [78, 64]].map(([x, y]) => `<path d="M${x} ${y - 6}L${x + 1.8} ${y - 1.8}L${x + 6} ${y}L${x + 1.8} ${y + 1.8}L${x} ${y + 6}L${x - 1.8} ${y + 1.8}L${x - 6} ${y}L${x - 1.8} ${y - 1.8}Z" fill="#ffd166" stroke="#c98a00" stroke-width="1.2"/>`).join('')}</g>`
      : '';
  return `<svg class="af-flower-svg" viewBox="12 6 76 112" aria-hidden="true">${sparkles}
<path d="M50 92V${top}" stroke="#4f9a3f" stroke-width="4" stroke-linecap="round"/>${leaves}
<g class="af-flower-head">${petals}<circle cx="50" cy="${top}" r="${r}" fill="#ffd166" stroke="#c98a00" stroke-width="2"/>${cheeks}${face}</g>
<path d="M26 90h48l-5 26H31z" fill="#d9825b" stroke="#9a4f2e" stroke-width="2.5" stroke-linejoin="round"/><path d="M23 86h54v8H23z" fill="#e9956b" stroke="#9a4f2e" stroke-width="2.5" stroke-linejoin="round"/><path d="M27 88h46" stroke="#6b4a2a" stroke-width="3" stroke-linecap="round"/></svg>`;
}
