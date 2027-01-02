// Klok kijken: the time logic, with no DOM, so all of it can be tested.
// A time is a number of minutes since midnight, 0..1439. The analogue clock shows it modulo 720
// (twelve hours); the oldest tier and the digital rounds also read and write 24-hour times.
//
// Dutch telling time works around the half hour: 2:25 is "vijf voor half drie", 2:30 "half drie",
// 2:40 "tien over half drie". English counts past and to the whole hour. German, as German schools
// teach it, counts past the hour up to twenty, then around the half hour ("fünf vor halb drei",
// "fünf nach halb drei"), then to the hour from twenty to: 2:20 "zwanzig nach zwei", 2:40 "zwanzig vor drei".
// French, as French schools teach it, counts on from the hour up to the half and back from the next hour by
// fives ("trois heures vingt-cinq", "quatre heures moins vingt-cinq", "quatre heures moins le quart"); other
// minutes after the half are said as they are ("trois heures trente-sept"). Spanish likewise with "y" and
// "menos" ("las tres y cuarto", "las cuatro menos cuarto"), for every minute after the half ("las cuatro menos
// veintitrés"), and "en punto" on the hour (docs/reference/i18n-fr-es.md).
// Czech, as Czech schools teach it: whole hours with their own noun form ("jedna hodina", "tři hodiny", "pět hodin"),
// "čtvrt na čtyři" (3:15), "půl čtvrté" (3:30), "tři čtvrtě na čtyři" (3:45), every other minute as the hour and the
// minutes ("tři hodiny a\u00a0pět minut"). Swedish counts past the hour up to twenty, around the half hour and to the
// next hour, like German ("fem i halv fyra", "tjugo i fyra"). Turkish says "saat üçü beş geçiyor" up to the half,
// "saat üç buçuk", then "saat dörde yirmi beş var"; the hour takes the accusative or the dative, from tables, never
// from a glued suffix (docs/reference/i18n-cs-sv-tr.md). Ukrainian, as Ukrainian schools teach it, says the hours as
// ordinals and counts toward the next hour: "третя година" (3:00), "п’ять хвилин на четверту" (3:05), "чверть на
// четверту", "пів на четверту", then "за двадцять хвилин четверта" (3:40), "за чверть четверта"; the ordinal in the
// accusative after "на" and in the nominative after "за", from tables, and the minutes with the noun form the number
// asks for (одна хвилина, дві хвилини, п’ять хвилин; after "за" одну хвилину) (docs/reference/i18n-uk.md).

export const DAY = 1440;
export const FACE = 720;

/** The tiers, youngest first: the step of the minutes, how many answers, how times are written. The ages
 *  follow SLO's tussendoelen (sources in tools/site/learn.mjs): t5 and ALARM_TIERS.t3 were 9-10 until
 *  12 Dec 2026 (Mark: "Klokkijken snappen kinderen wel tegen groep 5"). */
export const TIERS = Object.freeze({
  t1: Object.freeze({ age: '5-6', step: 60, options: 3, digital24: false, dayPart: false }),
  t2: Object.freeze({ age: '6-7', step: 30, options: 3, digital24: false, dayPart: false }),
  t3: Object.freeze({ age: '7-8', step: 15, options: 4, digital24: false, dayPart: false }),
  t4: Object.freeze({ age: '8-9', step: 5, options: 4, digital24: false, dayPart: false }),
  t5: Object.freeze({ age: '8-10', step: 1, options: 4, digital24: true, dayPart: true }),
});
export const TIER_IDS = Object.keys(TIERS);

const NL_NUM = ['nul', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien', 'twintig', 'eenentwintig', 'tweeëntwintig', 'drieëntwintig', 'vierentwintig', 'vijfentwintig', 'zesentwintig', 'zevenentwintig', 'achtentwintig', 'negenentwintig'];
const DE_NUM = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig'];
const FR_NUM = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf', 'vingt'];
const FR_TENS = { 2: 'vingt', 3: 'trente', 4: 'quarante', 5: 'cinquante' };
/** 0..59 in French, feminine (une heure, vingt et une minutes): "trente-sept", "vingt et une". */
const frNum = (n) => (n <= 20 ? FR_NUM[n] : n % 10 === 0 ? FR_TENS[n / 10] : `${FR_TENS[Math.floor(n / 10)]}${n % 10 === 1 ? ' et une' : `-${FR_NUM[n % 10]}`}`);
const ES_NUM = ['cero', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'twenty-one', 'twenty-two', 'twenty-three', 'twenty-four', 'twenty-five', 'twenty-six', 'twenty-seven', 'twenty-eight', 'twenty-nine'];

// Czech: the hour as said on its own (nominative, with its noun), after "na" (accusative) and after "půl" (the genitive
// of the ordinal, feminine: "půl čtvrté" is half way to the fourth hour). Index 1..12.
const CS_HOUR = [null, 'jedna hodina', 'dvě hodiny', 'tři hodiny', 'čtyři hodiny', 'pět hodin', 'šest hodin', 'sedm hodin', 'osm hodin', 'devět hodin', 'deset hodin', 'jedenáct hodin', 'dvanáct hodin'];
const CS_NA = [null, 'jednu', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset', 'jedenáct', 'dvanáct'];
const CS_HALF = [null, 'jedné', 'druhé', 'třetí', 'čtvrté', 'páté', 'šesté', 'sedmé', 'osmé', 'deváté', 'desáté', 'jedenácté', 'dvanácté'];
/** Czech minutes, feminine (minuta): 0..20 and the tens. */
const CS_NUM = ['nula', 'jedna', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset', 'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct', 'dvacet'];
const CS_TENS = { 2: 'dvacet', 3: 'třicet', 4: 'čtyřicet', 5: 'padesát' };
/** 1..59 minutes in Czech with the noun in the form the number asks for: "jedna minuta", "dvě minuty", "dvacet dvě
 *  minuty", "sedmnáct minut", and "dvacet jedna minut" (after a compound with jedna the genitive plural). */
function csMinutes(n) {
  const word = n <= 20 ? CS_NUM[n] : n % 10 === 0 ? CS_TENS[n / 10] : `${CS_TENS[Math.floor(n / 10)]} ${CS_NUM[n % 10]}`;
  const unit = n < 20 ? n : n % 10;
  return `${word} ${n === 1 ? 'minuta' : unit >= 2 && unit <= 4 ? 'minuty' : 'minut'}`;
}
// Swedish: the hours ("klockan är ett") and the minutes up to twenty ("en minut").
const SV_HOUR = [null, 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv'];
const SV_NUM = ['noll', 'en', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton', 'tjugo'];
// Turkish: the hour as it is (nominative), as the object of "geçiyor" (accusative) and with "var" (dative). Index 1..12.
const TR_HOUR = [null, 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki'];
const TR_ACC = [null, 'biri', 'ikiyi', 'üçü', 'dördü', 'beşi', 'altıyı', 'yediyi', 'sekizi', 'dokuzu', 'onu', 'on biri', 'on ikiyi'];
const TR_DAT = [null, 'bire', 'ikiye', 'üçe', 'dörde', 'beşe', 'altıya', 'yediye', 'sekize', 'dokuza', 'ona', 'on bire', 'on ikiye'];
const TR_NUM = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki', 'on üç', 'on dört', 'on beş', 'on altı', 'on yedi', 'on sekiz', 'on dokuz', 'yirmi', 'yirmi bir', 'yirmi iki', 'yirmi üç', 'yirmi dört', 'yirmi beş', 'yirmi altı', 'yirmi yedi', 'yirmi sekiz', 'yirmi dokuz'];
// Ukrainian: the hour as an ordinal, feminine (година): nominative ("третя година", "за чверть четверта") and accusative
// after "на" ("чверть на четверту"). Index 1..12.
const UK_NOM = [null, 'перша', 'друга', 'третя', 'четверта', 'п’ята', 'шоста', 'сьома', 'восьма', 'дев’ята', 'десята', 'одинадцята', 'дванадцята'];
const UK_ACC = [null, 'першу', 'другу', 'третю', 'четверту', 'п’яту', 'шосту', 'сьому', 'восьму', 'дев’яту', 'десяту', 'одинадцяту', 'дванадцяту'];
/** Ukrainian minutes 0..29, feminine (хвилина): the nominative; "одну" in the accusative after "за". */
const UK_NUM = ['нуль', 'одна', 'дві', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять', 'десять', 'одинадцять', 'дванадцять', 'тринадцять', 'чотирнадцять', 'п’ятнадцять', 'шістнадцять', 'сімнадцять', 'вісімнадцять', 'дев’ятнадцять', 'двадцять', 'двадцять одна', 'двадцять дві', 'двадцять три', 'двадцять чотири', 'двадцять п’ять', 'двадцять шість', 'двадцять сім', 'двадцять вісім', 'двадцять дев’ять'];
/** 1..29 minutes in Ukrainian with the noun in the form the number asks for: "одна хвилина", "дві хвилини", "п’ять
 *  хвилин", "двадцять одна хвилина"; `acc` for after "за": "за одну хвилину", "за двадцять одну хвилину". */
function ukMinutes(n, acc = false) {
  const unit = n % 10;
  const teen = n >= 10 && n < 20;
  const noun = !teen && unit === 1 ? (acc ? 'хвилину' : 'хвилина') : !teen && unit >= 2 && unit <= 4 ? 'хвилини' : 'хвилин';
  const word = acc && unit === 1 && !teen ? UK_NUM[n].replace(/одна$/, 'одну') : UK_NUM[n];
  return `${word} ${noun}`;
}

const mod = (a, n) => ((a % n) + n) % n;

/** The hour as it is written on the clock face: 1..12. */
export function hour12(t) {
  const h = Math.floor(mod(t, DAY) / 60) % 12;
  return h === 0 ? 12 : h;
}
const next12 = (h) => (h === 12 ? 1 : h + 1);

export function minuteOf(t) {
  return mod(t, DAY) % 60;
}

/** The time in words, 12-hour, lowercase (German nouns keep their capital): "kwart voor drie",
 *  "twenty-five past two", "Viertel vor drei". */
export function phrase(t, lang = 'nl') {
  const h = hour12(t);
  const m = minuteOf(t);
  if (lang === 'fr') return phraseFr(frHour(h === 12 ? 'midi' : h), frHour(next12(h) === 12 ? 'midi' : next12(h)), m); // 12 is midi on the face too
  if (lang === 'es') return phraseEs(h, m);
  if (lang === 'cs') return phraseCs(h, m);
  if (lang === 'sv') return phraseSv(h, m);
  if (lang === 'tr') return phraseTr(h, m);
  if (lang === 'uk') return phraseUk(h, m);
  return lang === 'en' ? phraseEn(h, m) : lang === 'de' ? phraseDe(h, m) : phraseNl(h, m);
}

/** A French hour: "une heure", "trois heures"; midi and minuit for the 24-hour clock (masculine: "midi et demi"). */
const frHour = (h) => (h === 'midi' || h === 'minuit' ? { word: h, masc: true } : { word: h === 1 ? 'une heure' : `${frNum(h)} heures`, masc: false });

function phraseFr(H, N, m) {
  if (m === 0) return H.word;
  if (m === 15) return `${H.word} et quart`;
  if (m === 30) return `${H.word} et ${H.masc ? 'demi' : 'demie'}`;
  if (m === 45) return `${N.word} moins le quart`;
  if (m > 30 && m % 5 === 0) return `${N.word} moins ${frNum(60 - m)}`; // 35, 40, 50, 55: "quatre heures moins dix"
  return `${H.word} ${frNum(m)}`; // "trois heures vingt-cinq", "trois heures sept", "trois heures trente-sept"
}

/** The hour in Spanish with its article: "la una", "las tres". */
const esHour = (h) => (h === 1 ? 'la una' : `las ${ES_NUM[h]}`);

function phraseEs(h, m) {
  const H = esHour(h);
  const N = esHour(next12(h));
  const mins = (n) => (n === 1 ? 'un minuto' : ES_NUM[n]);
  if (m === 0) return `${H} en punto`;
  if (m === 15) return `${H} y cuarto`;
  if (m === 30) return `${H} y media`;
  if (m === 45) return `${N} menos cuarto`;
  if (m < 30) return `${H} y ${mins(m)}`; // "las tres y diez", "las tres y siete"
  return `${N} menos ${mins(60 - m)}`; // "las cuatro menos veinte", "las cuatro menos veintitrés"
}

function phraseCs(h, m) {
  const N = next12(h);
  if (m === 0) return CS_HOUR[h]; // "tři hodiny"
  if (m === 15) return `čtvrt na ${CS_NA[N]}`; // "čtvrt na čtyři"
  if (m === 30) return `půl ${CS_HALF[N]}`; // "půl čtvrté"
  if (m === 45) return `tři čtvrtě na ${CS_NA[N]}`; // "tři čtvrtě na čtyři"
  return `${CS_HOUR[h]} a\u00a0${csMinutes(m)}`; // "tři hodiny a pět minut", "jedna hodina a sedmnáct minut"
}

function phraseSv(h, m) {
  const H = SV_HOUR[h];
  const N = SV_HOUR[next12(h)];
  const mins = (n) => (n % 5 === 0 ? SV_NUM[n] : n === 1 ? 'en minut' : `${SV_NUM[n]} minuter`);
  if (m === 0) return H; // "(klockan är) tre"
  if (m === 15) return `kvart över ${H}`;
  if (m === 30) return `halv ${N}`;
  if (m === 45) return `kvart i ${N}`;
  if (m <= 20) return `${mins(m)} över ${H}`; // 1..20: "tio över tre", "tjugo över tre"
  if (m < 30) return `${mins(30 - m)} i halv ${N}`; // 21..29: "fem i halv fyra"
  if (m < 40) return `${mins(m - 30)} över halv ${N}`; // 31..39: "fem över halv fyra"
  return `${mins(60 - m)} i ${N}`; // 40..59: "tjugo i fyra", "fem i fyra"
}

function phraseTr(h, m) {
  const N = next12(h);
  const mins = (n) => (n % 5 === 0 ? TR_NUM[n] : `${TR_NUM[n]} dakika`);
  if (m === 0) return `saat ${TR_HOUR[h]}`; // "saat üç"
  if (m === 15) return `saat ${TR_ACC[h]} çeyrek geçiyor`;
  if (m === 30) return `saat ${TR_HOUR[h]} buçuk`; // "saat üç buçuk", "saat on iki buçuk"
  if (m === 45) return `saat ${TR_DAT[N]} çeyrek var`;
  if (m < 30) return `saat ${TR_ACC[h]} ${mins(m)} geçiyor`; // "saat üçü beş geçiyor", "saat üçü on yedi dakika geçiyor"
  return `saat ${TR_DAT[N]} ${mins(60 - m)} var`; // "saat dörde yirmi beş var", "saat dörde yirmi üç dakika var"
}

function phraseUk(h, m) {
  const N = next12(h);
  if (m === 0) return `${UK_NOM[h]} година`; // "третя година"
  if (m === 15) return `чверть на ${UK_ACC[N]}`; // "чверть на четверту"
  if (m === 30) return `пів на ${UK_ACC[N]}`; // "пів на четверту"
  if (m === 45) return `за чверть ${UK_NOM[N]}`; // "за чверть четверта"
  if (m < 30) return `${ukMinutes(m)} на ${UK_ACC[N]}`; // "п’ять хвилин на четверту", "одна хвилина на четверту"
  return `за ${ukMinutes(60 - m, true)} ${UK_NOM[N]}`; // "за двадцять хвилин четверта", "за одну хвилину четверта"
}

function phraseDe(h, m) {
  const H = DE_NUM[h];
  const N = DE_NUM[next12(h)];
  const mins = (n) => (n % 5 === 0 ? DE_NUM[n] : n === 1 ? 'eine Minute' : `${DE_NUM[n]} Minuten`);
  if (m === 0) return `${h === 1 ? 'ein' : H} Uhr`; // "ein Uhr", but "fünf nach eins"
  if (m === 15) return `Viertel nach ${H}`;
  if (m === 30) return `halb ${N}`;
  if (m === 45) return `Viertel vor ${N}`;
  if (m <= 20) return `${mins(m)} nach ${H}`; // 1..20: "zehn nach drei", "zwanzig nach drei"
  if (m < 30) return `${mins(30 - m)} vor halb ${N}`; // 21..29: "fünf vor halb vier"
  if (m < 40) return `${mins(m - 30)} nach halb ${N}`; // 31..39: "fünf nach halb vier"
  return `${mins(60 - m)} vor ${N}`; // 40..59: "zwanzig vor vier", "fünf vor vier"
}

function phraseNl(h, m) {
  const H = NL_NUM[h];
  const N = NL_NUM[next12(h)];
  const mins = (n) => (n % 5 === 0 ? NL_NUM[n] : `${NL_NUM[n]} ${n === 1 ? 'minuut' : 'minuten'}`);
  if (m === 0) return `${H} uur`;
  if (m === 15) return `kwart over ${H}`;
  if (m === 30) return `half ${N}`;
  if (m === 45) return `kwart voor ${N}`;
  if (m < 15) return `${mins(m)} over ${H}`; // 1..14: "tien over drie"
  if (m < 30) return `${mins(30 - m)} voor half ${N}`; // 16..29: "vijf voor half vier"
  if (m < 45) return `${mins(m - 30)} over half ${N}`; // 31..44: "tien over half vier"
  return `${mins(60 - m)} voor ${N}`; // 46..59: "vijf voor vier"
}

function phraseEn(h, m) {
  const H = EN_NUM[h];
  const N = EN_NUM[next12(h)];
  const mins = (n) => (n % 5 === 0 ? EN_NUM[n] : `${EN_NUM[n]} ${n === 1 ? 'minute' : 'minutes'}`);
  if (m === 0) return `${H} o’clock`;
  if (m === 15) return `quarter past ${H}`;
  if (m === 30) return `half past ${H}`;
  if (m === 45) return `quarter to ${N}`;
  if (m < 30) return `${mins(m)} past ${H}`;
  return `${mins(60 - m)} to ${N}`;
}

/** Is it p.m. (noon to midnight)? 12:00 is p.m., 0:00 a.m. */
export const isPm = (t) => mod(t, DAY) >= 720;

/** Digital: "3:05" (12-hour) or "15:05" / "03:05" (24-hour); with `ampm` ([a.m., p.m.], American English, flag
 *  'en-us') a 24-hour time is written the American way instead: "3:05 p.m." (Common Core 2.MD.C.7). */
export function digital(t, { h24 = false, ampm = null } = {}) {
  const m = minuteOf(t);
  const mm = String(m).padStart(2, '0');
  if (h24 && ampm) return `${hour12(t)}:${mm} ${ampm[isPm(t) ? 1 : 0]}`;
  if (h24) return `${String(Math.floor(mod(t, DAY) / 60)).padStart(2, '0')}:${mm}`;
  return `${hour12(t)}:${mm}`;
}

/** Digital, 12-hour, as a digital clock shows it: always two digits for the hour ("03:30", "12:05"). */
export function digital12(t) {
  return `${String(hour12(t)).padStart(2, '0')}:${String(minuteOf(t)).padStart(2, '0')}`;
}

// ---------- the parts of the day (the 24-hour clock) ----------
// As Dutch schools teach it: 00:00-05:59 night, 06:00-11:59 morning, 12:00-17:59 afternoon,
// 18:00-23:59 evening. So 12:00 is "twaalf uur ’s middags", 18:00 "zes uur ’s avonds" and 00:00
// "twaalf uur ’s nachts". (The sun or moon on the face, isDay below, is a separate, older rule.)

export const DAY_PARTS = Object.freeze([
  Object.freeze({ id: 'night', from: 0 }),
  Object.freeze({ id: 'morning', from: 6 * 60 }),
  Object.freeze({ id: 'afternoon', from: 12 * 60 }),
  Object.freeze({ id: 'evening', from: 18 * 60 }),
]);
const PART_WORDS = Object.freeze({
  nl: Object.freeze({ night: '’s\u00a0nachts', morning: '’s\u00a0ochtends', afternoon: '’s\u00a0middags', evening: '’s\u00a0avonds' }), // never broken after ’s
  en: Object.freeze({ night: 'at night', morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening' }),
  de: Object.freeze({ night: 'nachts', morning: 'morgens', afternoon: 'nachmittags', evening: 'abends' }),
  fr: Object.freeze({ night: 'de la nuit', morning: 'du matin', afternoon: 'de l’après-midi', evening: 'du soir' }),
  es: Object.freeze({ night: 'de la madrugada', morning: 'de la mañana', afternoon: 'de la tarde', evening: 'de la noche' }),
  // Czech and Swedish say the morning in two words: until 9 "ráno" / "på morgonen", from 9 to 12 "dopoledne" /
  // "på förmiddagen" (EARLY_MORNING below); it is still the one part of the day. Turkish puts the part before the
  // time ("akşam saat yedi", phrase24).
  cs: Object.freeze({ night: 'v\u00a0noci', morning: 'ráno', afternoon: 'odpoledne', evening: 'večer' }),
  sv: Object.freeze({ night: 'på natten', morning: 'på morgonen', afternoon: 'på eftermiddagen', evening: 'på kvällen' }),
  tr: Object.freeze({ night: 'gece', morning: 'sabah', afternoon: 'öğleden sonra', evening: 'akşam' }),
  // Ukrainian: the genitive after a time ("сьома година ранку", "третя година дня"), of the hour the phrase names (ukPart)
  uk: Object.freeze({ night: 'ночі', morning: 'ранку', afternoon: 'дня', evening: 'вечора' }),
});
/** The late morning, 9:00-11:59, in Czech and Swedish (after a time and on its own). */
const LATE_MORNING = Object.freeze({
  cs: Object.freeze({ word: 'dopoledne' }),
  sv: Object.freeze({ word: 'på förmiddagen', alone: 'förmiddag' }),
});
const lateMorning = (t) => dayPart(t) === 'morning' && Math.floor(mod(t, DAY) / 60) >= 9;

/** The part of the day of a time: 'night', 'morning', 'afternoon' or 'evening'. */
export function dayPart(t) {
  const h = Math.floor(mod(t, DAY) / 60);
  return h < 6 ? 'night' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
}

/** The part of the day in words: "’s middags", "in the afternoon". */
export function partWord(t, lang = 'nl') {
  if (LATE_MORNING[lang] && lateMorning(t)) return LATE_MORNING[lang].word;
  return (PART_WORDS[lang] || PART_WORDS.nl)[dayPart(t)];
}

// The part of the day said on its own ("It is in the afternoon.", "14:00 is in the afternoon"): the same words, but
// French and Spanish use another form there than after a time ("trois heures de l'après-midi", but "c'est
// l'après-midi"; "las tres de la tarde", but "es por la tarde").
const PART_ALONE = Object.freeze({
  fr: Object.freeze({ night: 'la nuit', morning: 'le matin', afternoon: 'l’après-midi', evening: 'le soir' }),
  es: Object.freeze({ night: 'de madrugada', morning: 'por la mañana', afternoon: 'por la tarde', evening: 'por la noche' }),
  // Swedish names it ("Det är natt."); Czech and Turkish say it as after a time ("Je to v noci.", "Şimdi gece.").
  sv: Object.freeze({ night: 'natt', morning: 'morgon', afternoon: 'eftermiddag', evening: 'kväll' }),
  // Ukrainian names it in the nominative ("Зараз день.", "14:00 — це день")
  uk: Object.freeze({ night: 'ніч', morning: 'ранок', afternoon: 'день', evening: 'вечір' }),
});

/** The part of the day said on its own: partWord, but for French, Spanish and Swedish ("l’après-midi", "natt"). */
export function partAlone(t, lang = 'nl') {
  if (lang === 'sv' && lateMorning(t)) return LATE_MORNING.sv.alone;
  return PART_ALONE[lang] ? PART_ALONE[lang][dayPart(t)] : partWord(t, lang);
}

/** A 24-hour time in words: "vijf voor half drie ’s middags" (14:25), "twenty-five past two in the afternoon". */
export function phrase24(t, lang = 'nl') {
  if (lang === 'en' && mod(t, DAY) === 12 * 60) return 'twelve o’clock, midday'; // not "in the afternoon"
  if (lang === 'de' && mod(t, DAY) === 12 * 60) return 'zwölf Uhr mittags'; // not "nachmittags"
  if (lang === 'fr') {
    // the hour said is the next one for "moins" (11:45 "midi moins le quart"); 12 is midi, 0 minuit, with no part of the day
    const x = mod(t, DAY);
    const m = x % 60;
    const h24 = Math.floor(x / 60);
    const said = (h) => (h === 12 ? 'midi' : h === 0 ? 'minuit' : hour12(h * 60));
    const H = said(h24);
    const N = said((h24 + 1) % 24);
    const out = phraseFr(frHour(H), frHour(N), m);
    const named = m === 45 || (m > 30 && m % 5 === 0) ? N : H;
    return named === 'midi' || named === 'minuit' ? out : `${out} ${partWord(t, lang)}`;
  }
  if (lang === 'es' && mod(t, DAY) === 12 * 60) return 'las doce del mediodía';
  if (lang === 'es' && mod(t, DAY) === 0) return 'las doce de la noche'; // not "de la madrugada"
  if (lang === 'es' && minuteOf(t) === 0) return `${esHour(hour12(t))} ${partWord(t, lang)}`; // "las tres de la tarde", no "en punto"
  if (mod(t, DAY) === 12 * 60 && MIDDAY[lang]) return MIDDAY[lang]; // not "in the afternoon"
  if (lang === 'tr') return `${trPart(t)} ${phrase(t, lang)}`; // the part first: "akşam saat yedi"
  if (lang === 'uk') return `${phrase(t, lang)} ${partWord(namedHour(t), 'uk')}`; // "за двадцять хвилин шоста вечора" (17:40)
  return `${phrase(t, lang)} ${partWord(t, lang)}`;
}
/**
 * Turkish names the part of the day of the hour it says, as French does with midi and minuit: 17:40 is "akşam saat
 * altıya yirmi var" (six is evening), 05:59 "sabah saat altıya bir dakika var", 11:45 "öğlen saat on ikiye çeyrek
 * var" and 12:30 "öğlen saat on iki buçuk", 23:55 "gece saat on ikiye beş var". The four parts of the day themselves
 * (dayPart, the day strip, partWord) do not change.
 */
function trPart(t) {
  const said = mod(minuteOf(t) > 30 ? t + 60 - minuteOf(t) : t - minuteOf(t), DAY); // the whole hour the phrase names
  return said === 12 * 60 ? 'öğlen' : partWord(said, 'tr');
}
/** Ukrainian names the next hour for every minute but :00 ("п’ять хвилин на четверту" is 3:05), and the part of the day
 *  of that hour: 11:45 "за чверть дванадцята дня", 05:59 "за одну хвилину шоста ранку", 23:55 "за п’ять хвилин
 *  дванадцята ночі". The four parts themselves (dayPart, the day strip, partWord) do not change. */
const namedHour = (t) => mod(minuteOf(t) === 0 ? t : t + 60 - minuteOf(t), DAY);
const MIDDAY = Object.freeze({ cs: 'dvanáct hodin v\u00a0poledne', sv: 'tolv mitt på dagen', tr: 'öğlen saat on iki' });

/**
 * A time on the 12-hour face with its part of the day, as the daily rhythm says it: the 12-hour phrase and the part
 * after it ("zeven uur ’s ochtends", exactly as before); for Czech, Swedish and Turkish the 24-hour phrase, so the
 * part stands where the language puts it ("sabah saat yedi") and midday is midday ("dvanáct hodin v poledne").
 */
export function phraseWithPart(t, lang = 'nl') {
  if (lang === 'cs' || lang === 'sv' || lang === 'tr' || lang === 'uk') return phrase24(t, lang);
  return `${phrase(t, lang)} ${partWord(t, lang)}`;
}

/** Day or night on the clock face (oldest tier and the daily rhythm): 06:00 to 18:00 is day. */
export function isDay(t) {
  const x = mod(t, DAY);
  return x >= 6 * 60 && x <= 18 * 60;
}

// ---------- the hands ----------

/** Angles in degrees, clockwise from 12. The hour hand moves on with the minutes. */
export function minuteAngle(t) {
  return minuteOf(t) * 6;
}
export function hourAngle(t) {
  return (mod(t, FACE) / 720) * 360;
}

/** The angle of a point (x, y) around the centre (cx, cy), clockwise from 12, 0..360. */
export function pointAngle(x, y, cx, cy) {
  return mod((Math.atan2(x - cx, cy - y) * 180) / Math.PI, 360);
}

const angleGap = (a, b) => {
  const x = mod(a - b, 360);
  return Math.min(x, 360 - x);
};
/** The signed shortest turn from angle `from` to angle `to`, -180..180 (clockwise positive). */
export function turnBetween(from, to) {
  return mod(to - from + 180, 360) - 180;
}

/** Hand lengths in the clock drawing (art.js): the hour hand reaches 48, the minute hand 74. */
export const HOUR_REACH = 55;

/**
 * Which hand a finger at angle `a` and distance `r` from the centre grabs. Beyond the hour hand's
 * reach it is always the long hand; inside it, the hour hand when it is within 20 degrees (so the
 * hands lying on top of each other, as at 12:00, still give the short hand), else the nearer hand.
 */
export function pickHand(a, r, t) {
  if (r > HOUR_REACH) return 'minute';
  if (angleGap(a, hourAngle(t)) <= 20) return 'hour';
  return angleGap(a, hourAngle(t)) < angleGap(a, minuteAngle(t)) ? 'hour' : 'minute';
}

/**
 * Turning the long hand with a finger. The raw angle is followed with the signed shortest turn
 * between pointer events (also from the hand to where the finger first lands), so passing 12
 * forwards moves the hour on and backwards moves it back, also with a big step size or a fast
 * flick. The time is snapped to `step` minutes only for what the clock shows.
 *   const drag = minuteDrag(time, angle, step); time = drag.move(newAngle);
 */
export function minuteDrag(t, a, step = 5) {
  const snap = Math.min(step, 60);
  const start = t;
  let raw = 0; // minutes turned since the start, unsnapped
  let last = minuteAngle(t);
  const move = (b) => {
    raw += turnBetween(last, b) / 6;
    last = b;
    const total = start + raw;
    return mod(Math.round(total / snap) * snap, DAY);
  };
  const first = move(a);
  return { first, move };
}

/** Drag the hour hand to angle `a`: the nearest whole hour, the minutes stay. */
export function dragHour(t, a) {
  const m = minuteOf(t);
  const raw = mod(a - m * 0.5, 360) / 30; // where the hour would be with these minutes
  let h = Math.round(raw) % 12;
  const pm = Math.floor(mod(t, DAY) / 60) >= 12;
  return mod((h + (pm ? 12 : 0)) * 60 + m, DAY);
}

/** + or - one step of the minutes (with the hour carried), or one hour. */
export function nudge(t, minutes) {
  return mod(t + minutes, DAY);
}

/** Two times show the same on the clock face. */
export function sameFace(a, b) {
  return mod(a, FACE) === mod(b, FACE);
}

// ---------- random, seeded (so a round is the same each time it is played) ----------

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];

function shuffle(rng, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A random time on the tier's grid. Up to the 5-minute tier on a 12-hour face (1:00..12:55). */
export function randomTime(tierId, rng) {
  return randomOn(TIERS[tierId], rng);
}

/** The same for any grid `{ step, digital24 }` (the digital rounds use their own grids). */
function randomOn(tier, rng) {
  const m = Math.floor(rng() * (60 / tier.step)) * tier.step;
  if (tier.digital24) return Math.floor(rng() * 24) * 60 + m;
  const h = 1 + Math.floor(rng() * 12);
  return (h % 12) * 60 + m + (rng() < 0.5 ? 0 : 720); // morning or afternoon: the face is the same
}

/** How an answer is written for this tier: the words, or 24-hour digital for the oldest. */
export function label(t, tierId, lang, ampm = null) {
  return TIERS[tierId].digital24 ? digital(t, { h24: true, ampm }) : phrase(t, lang);
}

/**
 * The answer options for a time: the right one plus plausible mistakes, all on the tier's grid,
 * all written differently, shuffled. The mistakes are the ones children really make: an hour off
 * ("half drie" is 2:30, not 3:30), a step off, the hands swapped, half an hour off, and for the
 * oldest the twelve-hour flip (3:47 vs 15:47). Each mistake comes from a different kind where it
 * can, and the right answer is as often the earliest, a middle or the latest time of the row (its
 * place is drawn first), so no simple rule finds it. Never an hour too early and an hour too late
 * together.
 */
export function answerOptions(t, tierId, rng, lang = 'nl') {
  return optionsOn(t, TIERS[tierId], rng, (x) => label(x, tierId, lang));
}

/**
 * The options on any grid `{ step, options, digital24 }`, each written by `labelOf` (which must
 * write different times differently: the words, 12-hour digits for the face, 24-hour digits or
 * the words with the part of the day).
 */
function optionsOn(t, tier, rng, labelOf) {
  const step = tier.step;
  const span = tier.digital24 ? DAY : FACE;
  const n = tier.options;
  const onGrid = (x) => minuteOf(x) % step === 0;
  const rel = (x) => mod(x - t + span / 2, span) - span / 2; // minutes before (-) or after (+) the answer
  const h = hour12(t);
  const m = minuteOf(t);
  const swapped = ((m === 0 ? 12 : Math.round(m / 5)) % 12) * 60 + ((h % 12) * 5) % 60;
  const bigStep = step >= 60 ? 120 : step;
  const kinds = {
    hour: [60, 120],
    step: step >= 60 ? [120, 180] : [step, 2 * step],
    other: [...(step <= 30 ? [30] : []), step >= 60 ? 240 : 3 * bigStep],
  };
  const right = labelOf(t);
  const out = [{ t: mod(t, DAY), text: right, correct: true }];
  const seen = new Set([right]);
  const offs = new Set();
  const sameAsRight = (x) => (tier.digital24 ? mod(x, DAY) === mod(t, DAY) : sameFace(x, t));
  const add = (x) => {
    x = mod(x, DAY);
    if (out.length >= n || !onGrid(x) || sameAsRight(x)) return false;
    const off = rel(x);
    if (Math.abs(off) === 60 && offs.has(-off)) return false; // never an hour on both sides
    const text = labelOf(x);
    if (seen.has(text)) return false;
    seen.add(text);
    offs.add(off);
    out.push({ t: x, text, correct: false });
    return true;
  };
  // where the right answer sits in the row of times: drawn first, evenly
  const before = Math.floor(rng() * n);
  const need = { [-1]: before, [1]: n - 1 - before };
  const extras = () => {
    const xs = [swapped];
    if (tier.digital24) xs.push(t + 720, t - 720);
    for (let k = 0; k < 6; k++) xs.push(randomOn(tier, rng));
    return shuffle(rng, xs);
  };
  for (const side of shuffle(rng, [-1, 1])) {
    let got = 0;
    // one mistake per kind first, then anything on this side
    for (const kind of shuffle(rng, Object.keys(kinds))) {
      if (got >= need[side]) break;
      const ds = kind === 'other' && tier.digital24 && side < 0 ? [720, ...kinds.other] : kinds[kind]; // the twelve-hour flip
      for (const d of ds) {
        if (Math.sign(rel(t + side * d)) !== side) continue;
        if (add(t + side * d)) {
          got++;
          break;
        }
      }
    }
    for (const x of extras()) {
      if (got >= need[side]) break;
      if (Math.sign(rel(x)) === side && add(x)) got++;
    }
    for (let d = step; got < need[side] && d < span / 2; d += step) if (add(t + side * d)) got++;
  }
  for (let guard = 0; out.length < n && guard < 200; guard++) add(randomOn(tier, rng));
  return shuffle(rng, out);
}

// ---------- the daily rhythm (youngest): whole hours with a sun or a moon ----------

export const ACTIVITIES = Object.freeze([
  Object.freeze({ id: 'breakfast', t: 7 * 60 }),
  Object.freeze({ id: 'school', t: 8 * 60 }),
  Object.freeze({ id: 'lunch', t: 12 * 60 }),
  Object.freeze({ id: 'play', t: 15 * 60 }),
  Object.freeze({ id: 'dinner', t: 18 * 60 }),
  Object.freeze({ id: 'bath', t: 19 * 60 }),
  Object.freeze({ id: 'bed', t: 20 * 60 }),
]);

// The daily rhythm in three parts ('klok-kunst', with the redrawn pictures; Mark's mail of 17 Dec 2026: "Dagritme is
// 10 tekeningen waarvan 4 hetzelfde? Wtf? En dat 3 rondes?"). Fifteen activities, five in each part of the day, at
// whole hours a Dutch child of 4 to 6 knows; round 1 is the morning, round 2 the afternoon, round 3 the evening, each
// activity once (DAY_PART_LEN). A random round takes DAY_RANDOM_LEN of them from the whole day, each once. Only the
// evening has two at the same hour (teeth and the story at 20:00: a child's evening has no five whole hours).
export const DAY_ACTIVITIES = Object.freeze([
  Object.freeze({ id: 'wake', t: 7 * 60, part: 'morning' }),
  Object.freeze({ id: 'breakfast', t: 8 * 60, part: 'morning' }),
  Object.freeze({ id: 'school', t: 9 * 60, part: 'morning' }),
  Object.freeze({ id: 'fruit', t: 10 * 60, part: 'morning' }), // het tienuurtje
  Object.freeze({ id: 'crafts', t: 11 * 60, part: 'morning' }),
  Object.freeze({ id: 'lunch', t: 12 * 60, part: 'afternoon' }),
  Object.freeze({ id: 'gym', t: 13 * 60, part: 'afternoon' }),
  Object.freeze({ id: 'play', t: 15 * 60, part: 'afternoon' }),
  Object.freeze({ id: 'swim', t: 16 * 60, part: 'afternoon' }),
  Object.freeze({ id: 'dog', t: 17 * 60, part: 'afternoon' }),
  Object.freeze({ id: 'dinner', t: 18 * 60, part: 'evening' }),
  Object.freeze({ id: 'bath', t: 19 * 60, part: 'evening' }),
  Object.freeze({ id: 'teeth', t: 20 * 60, part: 'evening' }),
  Object.freeze({ id: 'story', t: 20 * 60, part: 'evening' }),
  Object.freeze({ id: 'sleep', t: 21 * 60, part: 'evening' }),
]);
/** The part of the day of each fixed round of the daily rhythm: round 1 the morning, 2 the afternoon, 3 the evening. */
export const DAY_ROUND_PARTS = Object.freeze(['morning', 'afternoon', 'evening']);
export const DAY_PART_LEN = 5;
export const DAY_RANDOM_LEN = 7;

/**
 * Three clocks to choose from for an activity: its own time and two others that are far enough
 * away (3 hours or more), each a different time. `easy` (the first rounds) also leaves out clocks that look the same
 * apart from the sun or the moon (7:00 and 19:00). `list`: the old seven (ACTIVITIES) or DAY_ACTIVITIES.
 */
export function dayOptions(activityId, rng, { easy = false, list = ACTIVITIES } = {}) {
  const act = list.find((a) => a.id === activityId);
  const far = list.filter((a) => a.id !== act.id && Math.abs(a.t - act.t) >= 180 && !(easy && sameFace(a.t, act.t)));
  const picks = [];
  for (const a of shuffle(rng, far)) {
    if (picks.length === 2) break;
    if (picks.some((p) => p.t === a.t)) continue; // two activities at the same hour: one clock
    if (easy && picks.some((p) => sameFace(p.t, a.t))) continue; // two clocks that look alike
    picks.push(a);
  }
  return shuffle(rng, [{ t: act.t, correct: true }, ...picks.map((a) => ({ t: a.t, correct: false }))]);
}

/**
 * The questions of a daily-rhythm round with the fifteen activities: a fixed round (1-3) is its part of the day, each
 * of its five activities once, shuffled; a random round (0) seven activities of the whole day, each once, two or
 * more from every part.
 */
function dayPartsRound(rng, round) {
  let acts;
  if (round >= 1 && round <= DAY_ROUND_PARTS.length) acts = shuffle(rng, DAY_ACTIVITIES.filter((a) => a.part === DAY_ROUND_PARTS[round - 1]));
  else {
    const two = DAY_ROUND_PARTS.flatMap((part) => shuffle(rng, DAY_ACTIVITIES.filter((a) => a.part === part)).slice(0, 2));
    const rest = shuffle(rng, DAY_ACTIVITIES.filter((a) => !two.includes(a)));
    acts = shuffle(rng, [...two, ...rest.slice(0, DAY_RANDOM_LEN - two.length)]);
  }
  return acts.map((act) => ({ activity: act.id, target: act.t, options: dayOptions(act.id, rng, { easy: round > 0 && round <= 2, list: DAY_ACTIVITIES }) }));
}

// ---------- rounds ----------

export const MODES = Object.freeze(['set', 'read', 'day', 'dig', 'alarm']);
export const ROUND_LEN = 10;
export const ROUNDS_PER_TIER = 3;

/** The tiers of a kind of round: the daily rhythm has one, the digital clock and the alarm three, the rest five. */
export function tiersOf(mode) {
  return mode === 'day' ? ['t1'] : mode === 'dig' ? DIG_TIER_IDS : mode === 'alarm' ? ALARM_TIER_IDS : TIER_IDS;
}

/** The fixed rounds: 3 per tier of every kind. */
export function roundIds() {
  const ids = [];
  for (const mode of MODES) for (const tier of tiersOf(mode)) for (let r = 1; r <= ROUNDS_PER_TIER; r++) ids.push(`${mode}-${tier}-${r}`);
  return ids;
}

export function parseRoundId(id) {
  const [mode, tier, r] = String(id).split('-');
  return { mode, tier, round: Number(r) };
}

/**
 * The questions of a round. Fixed rounds use a seed from their id, random practice a fresh seed.
 * set:  { target, start }   read: { target, options }   day: { activity, target, options }
 * alarm: { kind: 'alarm', target, start, who }
 * `dayParts` ('klok-kunst', passed in by klok.js): the daily rhythm with its fifteen activities, a part of the day a round.
 */
export function makeRound({ mode, tier, seed, lang = 'nl', round = 0, dayParts = false }) {
  if (mode === 'dig') return makeDigRound({ tier, seed, lang, round });
  if (mode === 'alarm') return makeAlarmRound({ tier, seed, round });
  const rng = mulberry32(seed);
  if (mode === 'day' && dayParts) return dayPartsRound(rng, round);
  const qs = [];
  if (mode === 'day') {
    let prev = null;
    for (let i = 0; i < ROUND_LEN; i++) {
      let act = pick(rng, ACTIVITIES);
      for (let g = 0; g < 10 && act.id === prev; g++) act = pick(rng, ACTIVITIES);
      prev = act.id;
      qs.push({ activity: act.id, target: act.t, options: dayOptions(act.id, rng, { easy: round > 0 && round <= 2 }) });
    }
    return qs;
  }
  const used = new Set();
  for (let i = 0; i < ROUND_LEN; i++) {
    let target = randomTime(tier, rng);
    for (let g = 0; g < 50 && used.has(mod(target, TIERS[tier].digital24 ? DAY : FACE)); g++) target = randomTime(tier, rng);
    used.add(mod(target, TIERS[tier].digital24 ? DAY : FACE));
    if (mode === 'set') {
      let start = randomTime(tier, rng);
      for (let g = 0; g < 50 && sameFace(start, target); g++) start = randomTime(tier, rng);
      qs.push({ target, start });
    } else qs.push({ target, options: answerOptions(target, tier, rng, lang) });
  }
  return qs;
}

/** Stars for a round (10 questions, or the daily rhythm's 5 or 7): no mistakes 3, one or two 2, more 1. */
export function starsFor(mistakes) {
  return mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
}

/** Which hand a hint points at: the minute hand while the minutes are wrong, then the hour hand. */
export function hintHand(current, target) {
  return minuteOf(current) !== minuteOf(target) ? 'minute' : 'hour';
}

/** Where the long hand points, as a number on the face (12 for 0 minutes) or between numbers. */
export function minutePosition(t) {
  const m = minuteOf(t);
  return m % 5 === 0 ? (m === 0 ? 12 : m / 5) : null;
}

// ---------- digital clocks (Digitaal), as groep 4-5 learns them ----------
// Three tiers. t1: a digital time to its analogue clock and back, whole hours (round 1) and half
// hours, 12-hour. t2: quarters (round 1) and five minutes: set a digital clock (hour and minute
// steppers) to an analogue clock or to the words, and say a digital time in words ("04:25" is
// "vijf voor half vijf"). t3: the 24-hour clock: "14:25" to and from "vijf voor half drie
// ’s middags", an analogue clock with its part of the day to the 24-hour time, and which of two
// times is later. Analogue and digital always show the same time: everything is drawn from `t`.

export const DIG_TIERS = Object.freeze({
  t1: Object.freeze({ age: '7-8', kinds: Object.freeze({ d2a: 5, a2d: 5 }), steps: Object.freeze([60, 30]), options: 3, h24: false }),
  t2: Object.freeze({ age: '7-9', kinds: Object.freeze({ setA: 3, setP: 3, say: 4 }), steps: Object.freeze([15, 5]), options: 4, h24: false }),
  t3: Object.freeze({ age: '8-10', kinds: Object.freeze({ say24: 3, write24: 2, clock24: 3, later: 2 }), steps: Object.freeze([15, 5]), options: 4, h24: true }),
});
export const DIG_TIER_IDS = Object.keys(DIG_TIERS);
/** The kinds of question that are set with the steppers; the others pick one of the options. */
export const DIG_SET_KINDS = Object.freeze(['setA', 'setP']);

/** The minute grid of a digital round: round 1 the easier one, rounds 2-3 and random the finer one. */
export function digStep(tierId, round = 0) {
  const { steps } = DIG_TIERS[tierId];
  return round === 1 ? steps[0] : steps[1];
}

/** How an option of a kind of question is written (and so what makes two options different). */
export function digLabel(kind, t, lang = 'nl', ampm = null) {
  if (kind === 'd2a' || kind === 'a2d' || kind === 'setA' || kind === 'setP') return digital12(t);
  if (kind === 'say') return phrase(t, lang);
  if (kind === 'say24') return phrase24(t, lang);
  return digital(t, { h24: true, ampm }); // write24, clock24, later
}

/** Does this kind of question read the whole day (24 hours) or only the face (12 hours)? */
export function digIs24(kind) {
  return kind === 'say24' || kind === 'write24' || kind === 'clock24' || kind === 'later';
}

/**
 * The digital clock's steppers: the hour goes round 1..12 and the minutes round 00..55 on their
 * own (like a real digital clock being set, the hour does not move with the minutes). 12-hour.
 */
export function stepDigit(t, part, dir, step = 5) {
  const x = mod(t, FACE);
  const h = Math.floor(x / 60);
  const m = x % 60;
  if (part === 'hour') return mod(h + dir, 12) * 60 + m;
  return h * 60 + mod(m + dir * step, 60);
}

/** A time as a child reads the 12-hour digits: 12:45 reads as the biggest hour, 00:25 as 12:25. */
const read12 = (x) => hour12(x) * 60 + minuteOf(x);

/** Would the 12-hour reading of two times point at the wrong one as later (09:40 against 21:15)? */
export function laterMisleads(a, b) {
  return read12(a) !== read12(b) && read12(a) > read12(b) !== mod(a, DAY) > mod(b, DAY);
}

/**
 * Which is later in the day: two times at least an hour apart. `tricky` asks for a pair where the
 * 12-hour reading points the wrong way (09:40 and 21:15: 9:40 looks later than 9:15), the other
 * pairs read the same either way.
 */
function laterPair(rng, step, tricky, used) {
  const grid = { step, digital24: true };
  let pair = null;
  for (let g = 0; g < 400; g++) {
    const a = randomOn(grid, rng);
    const b = randomOn(grid, rng);
    if (Math.abs(a - b) < 60 || used.has(Math.max(a, b))) continue;
    pair = [a, b];
    if (laterMisleads(a, b) === tricky) break;
  }
  return pair;
}

/**
 * The questions of a digital round. Every question has a `kind` and a `target`; set kinds have a
 * `start` (never the target), the others `options` ({ t, text, correct }; one right, no time twice).
 */
export function makeDigRound({ tier, seed, lang = 'nl', round = 0 }) {
  const info = DIG_TIERS[tier];
  const rng = mulberry32(seed);
  const step = digStep(tier, round);
  const kinds = shuffle(rng, Object.entries(info.kinds).flatMap(([k, n]) => Array(n).fill(k)));
  const used = new Set(); // targets so far: the face for 12-hour kinds, the whole day for 24-hour
  const usedFace = new Set();
  let tricky = rng() < 0.5;
  const qs = [];
  for (const kind of kinds) {
    const h24 = digIs24(kind);
    const grid = { step, digital24: h24, options: kind === 'later' ? 2 : info.options };
    if (kind === 'later') {
      const [a, b] = laterPair(rng, step, tricky, used);
      tricky = !tricky;
      const target = Math.max(a, b);
      used.add(target);
      usedFace.add(mod(target, FACE));
      const options = shuffle(rng, [a, b].map((x) => ({ t: x, text: digLabel(kind, x, lang), correct: x === target })));
      qs.push({ kind, target, options });
      continue;
    }
    let target = randomOn(grid, rng);
    const taken = (x) => (h24 ? used.has(mod(x, DAY)) : usedFace.has(mod(x, FACE)));
    for (let g = 0; g < 80 && taken(target); g++) target = randomOn(grid, rng);
    if (!h24) target = mod(target, FACE); // a 12-hour question: the face only
    used.add(mod(target, DAY));
    usedFace.add(mod(target, FACE));
    if (DIG_SET_KINDS.includes(kind)) {
      let start = mod(randomOn(grid, rng), FACE);
      for (let g = 0; g < 50 && (sameFace(start, target) || minuteOf(start) === minuteOf(target) || hour12(start) === hour12(target)); g++) start = mod(randomOn(grid, rng), FACE);
      qs.push({ kind, target, start });
    } else {
      qs.push({ kind, target, options: optionsOn(target, grid, rng, (x) => digLabel(kind, x, lang)) });
    }
  }
  return qs;
}

// ---------- Wekker zetten: setting an alarm clock ----------
// A sleeper wants to wake up at a time given in words; the child sets the alarm clock with up and
// down buttons for the hours and the minutes, and when it is right the alarm rings (softly).
// t1: whole hours (round 1) and half hours, 12-hour, the time in words AND on an analogue clock.
// t2: quarters (round 1) and five minutes, 12-hour, the words only ("vijf voor half acht").
// t3: the 24-hour alarm clock, quarters (round 1) and five minutes, the words with the part of the
//     day ("kwart over drie ’s middags" is 15:15). The hours of a 24-hour alarm clock go round 0..23.

export const ALARM_TIERS = Object.freeze({
  t1: Object.freeze({ age: '6-7', steps: Object.freeze([60, 30]), h24: false, clock: true }),
  t2: Object.freeze({ age: '7-9', steps: Object.freeze([15, 5]), h24: false, clock: false }),
  t3: Object.freeze({ age: '8-10', steps: Object.freeze([15, 5]), h24: true, clock: false }),
});
export const ALARM_TIER_IDS = Object.keys(ALARM_TIERS);

/** The sleepers, by id (their names are strings: klok.alarm.who.<id>). Night animals wake up in the evening. */
export const SLEEPERS = Object.freeze(['flower', 'bear', 'rabbit', 'cat', 'mouse', 'grandpa', 'owl', 'hedgehog']);
const NIGHT_SLEEPERS = Object.freeze(['owl', 'hedgehog']);

/** The minute grid of an alarm round: round 1 the easier one, rounds 2-3 and random the finer one. */
export function alarmStep(tierId, round = 0) {
  const { steps } = ALARM_TIERS[tierId];
  return round === 1 ? steps[0] : steps[1];
}

/**
 * The alarm clock's buttons: the hour goes round on its own (1..12, or 0..23 on a 24-hour alarm
 * clock), the minutes round 00..55 on their own by `step`, as on a real alarm clock.
 */
export function stepAlarm(t, part, dir, step = 5, h24 = false) {
  const span = h24 ? DAY : FACE;
  const x = mod(t, span);
  const h = Math.floor(x / 60);
  const m = x % 60;
  if (part === 'hour') return mod(h + dir, span / 60) * 60 + m;
  return h * 60 + mod(m + dir * Math.min(step, 60), 60);
}

/** Is the alarm clock set right? 12-hour: the same on the face; 24-hour: the same time of day. */
export function alarmRight(cur, target, h24 = false) {
  return h24 ? mod(cur, DAY) === mod(target, DAY) : sameFace(cur, target);
}

/** The alarm clock's display: "07:15" (12-hour, two digits) or "15:15". */
export function alarmDisplay(t, h24 = false, ampm = null) {
  return h24 ? digital(t, { h24: true, ampm }) : digital12(t);
}

/** The wake-up time in words: "kwart over zeven", or with the part of the day on the 24-hour clock. */
export function alarmPhrase(t, h24 = false, lang = 'nl') {
  return h24 ? phrase24(t, lang) : phrase(t, lang);
}

/**
 * The questions of an alarm round: { target, start, who }. The start differs from the target in the
 * hour and (where the grid has minutes) in the minutes, so both buttons are needed; no target twice.
 */
export function makeAlarmRound({ tier, seed, round = 0 }) {
  const info = ALARM_TIERS[tier];
  const rng = mulberry32(seed);
  const step = alarmStep(tier, round);
  const span = info.h24 ? DAY : FACE;
  const grid = { step, digital24: info.h24 };
  const used = new Set();
  const qs = [];
  let prevWho = null;
  for (let i = 0; i < ROUND_LEN; i++) {
    let target = mod(randomOn(grid, rng), span);
    for (let g = 0; g < 80 && used.has(target); g++) target = mod(randomOn(grid, rng), span);
    used.add(target);
    let start = mod(randomOn(grid, rng), span);
    for (let g = 0; g < 80 && (alarmRight(start, target, info.h24) || Math.floor(start / 60) === Math.floor(target / 60) || (step < 60 && minuteOf(start) === minuteOf(target))); g++) {
      start = mod(randomOn(grid, rng), span);
    }
    const night = info.h24 && (dayPart(target) === 'evening' || dayPart(target) === 'night');
    const pool = night ? NIGHT_SLEEPERS : SLEEPERS.filter((s) => !info.h24 || !NIGHT_SLEEPERS.includes(s));
    let who = pick(rng, pool);
    for (let g = 0; g < 10 && who === prevWho; g++) who = pick(rng, pool);
    prevWho = who;
    qs.push({ kind: 'alarm', target, start, who });
  }
  return qs;
}
