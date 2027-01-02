// Parental gate: an adult question before buying, restoring or leaving the app. Google's
// Families policy and Apple's Kids category both ask for one. The sum is written out in words
// ("zeven keer acht", "seven times eight", "sieben mal acht", "sept fois huit", "siete por ocho", "sedm krát osm",
// "sju gånger åtta", "yedi kere sekiz", "сім помножити на вісім"), so a child who cannot read yet cannot even see what is asked, and the
// answer is typed, so tapping around never gets through. Every wrong answer brings a new
// question; after MAX_TRIES wrong answers the gate closes.

export const MAX_TRIES = 3;
const WORDS = {
  nl: ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  de: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'],
  fr: ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze'],
  es: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'],
  cs: ['nula', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset', 'jedenáct', 'dvanáct'],
  sv: ['noll', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio', 'tio', 'elva', 'tolv'],
  tr: ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz', 'on', 'on bir', 'on iki'],
  uk: ['нуль', 'один', 'два', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять', 'десять', 'одинадцять', 'дванадцять'],
};
const ASK = {
  nl: (a, b) => `Hoeveel is ${a} keer ${b}?`,
  en: (a, b) => `What is ${a} times ${b}?`,
  de: (a, b) => `Wie viel ist ${a} mal ${b}?`,
  fr: (a, b) => `Combien font ${a} fois ${b}\u00a0?`,
  es: (a, b) => `¿Cuánto es ${a} por ${b}?`,
  cs: (a, b) => `Kolik je ${a} krát ${b}?`,
  sv: (a, b) => `Vad är ${a} gånger ${b}?`,
  tr: (a, b) => `${a.replace(/^./, (c) => c.toLocaleUpperCase('tr-TR'))} kere ${b} kaç eder?`,
  uk: (a, b) => `Скільки буде ${a} помножити на ${b}?`,
};

/** A random number in [0, 1), from the crypto source when there is one. */
export function secureRandom() {
  const c = globalThis.crypto;
  if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  return Math.random();
}

/** a x b with a in 6..12 and b in 3..9: answers 18..108, never a one-digit guess. */
export function makeQuestion(rand = secureRandom, lang = 'nl') {
  const a = 6 + Math.floor(rand() * 7);
  const b = 3 + Math.floor(rand() * 7);
  const l = WORDS[lang] ? lang : 'nl';
  return { a, b, text: ASK[l](WORDS[l][a], WORDS[l][b]), answer: a * b };
}

// The question without a sum (release flag 'tafels-vraag'; asked in Tafels, where a child practises exactly the
// times sums the gate asks): a number of four digits written out in words ("achtduizend vierhonderdzevenenvijftig"),
// to be typed in digits. A child who practises the tables (groep 4-5) reads numbers up to a thousand at most, and
// the long written-out number is hard to read before groep 6; nothing to calculate, nothing to guess.
const UNITS = {
  nl: ['', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen'],
  en: ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'],
  de: ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'],
  fr: ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'],
  es: ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'],
  cs: ['', 'jedna', 'dva', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět'],
  sv: ['', 'ett', 'två', 'tre', 'fyra', 'fem', 'sex', 'sju', 'åtta', 'nio'],
  tr: ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'],
  uk: ['', 'один', 'два', 'три', 'чотири', 'п’ять', 'шість', 'сім', 'вісім', 'дев’ять'],
};
const TEENS = {
  nl: ['tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'],
  en: ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
  de: ['zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'],
  fr: ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'],
  es: ['diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve'],
  cs: ['deset', 'jedenáct', 'dvanáct', 'třináct', 'čtrnáct', 'patnáct', 'šestnáct', 'sedmnáct', 'osmnáct', 'devatenáct'],
  sv: ['tio', 'elva', 'tolv', 'tretton', 'fjorton', 'femton', 'sexton', 'sjutton', 'arton', 'nitton'],
  tr: ['on', 'on bir', 'on iki', 'on üç', 'on dört', 'on beş', 'on altı', 'on yedi', 'on sekiz', 'on dokuz'],
  uk: ['десять', 'одинадцять', 'дванадцять', 'тринадцять', 'чотирнадцять', 'п’ятнадцять', 'шістнадцять', 'сімнадцять', 'вісімнадцять', 'дев’ятнадцять'],
};
const TENS = {
  nl: ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'],
  en: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'],
  de: ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'],
  fr: ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'], // 70 and 90 count on from 60 and 80
  es: ['', '', 'veinte', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'],
  cs: ['', '', 'dvacet', 'třicet', 'čtyřicet', 'padesát', 'šedesát', 'sedmdesát', 'osmdesát', 'devadesát'],
  sv: ['', '', 'tjugo', 'trettio', 'fyrtio', 'femtio', 'sextio', 'sjuttio', 'åttio', 'nittio'],
  tr: ['', '', 'yirmi', 'otuz', 'kırk', 'elli', 'altmış', 'yetmiş', 'seksen', 'doksan'],
  uk: ['', '', 'двадцять', 'тридцять', 'сорок', 'п’ятдесят', 'шістдесят', 'сімдесят', 'вісімдесят', 'дев’яносто'],
};
// Czech hundreds and the word for thousand after 1, 2-4 and 5-9 (sto, dvě stě, tři sta, pět set; tisíc, dva tisíce, pět tisíc)
const CS_HUNDREDS = ['', 'sto', 'dvě stě', 'tři sta', 'čtyři sta', 'pět set', 'šest set', 'sedm set', 'osm set', 'devět set'];
const csThousands = (n) => (n === 1 ? 'tisíc' : `${UNITS.cs[n]} ${n <= 4 ? 'tisíce' : 'tisíc'}`);
// Ukrainian hundreds, and thousand after 1, 2-4 and 5-9 with the feminine одна, дві (тисяча, дві тисячі, п’ять тисяч)
const UK_HUNDREDS = ['', 'сто', 'двісті', 'триста', 'чотириста', 'п’ятсот', 'шістсот', 'сімсот', 'вісімсот', 'дев’ятсот'];
const ukThousands = (n) => (n === 1 ? 'тисяча' : n === 2 ? 'дві тисячі' : `${UNITS.uk[n]} ${n <= 4 ? 'тисячі' : 'тисяч'}`);
// Spanish writes 21..29 as one word
const ES_VEINTI = ['veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const ES_HUNDREDS = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];

/** 1..99 in words: "zevenenvijftig" (tweeëntwintig, drieëntwintig), "fifty-seven", "siebenundfünfzig". */
function under100(n, l) {
  if (l === 'fr') return frUnder100(n);
  if (n < 10) return l === 'de' && n === 1 ? 'eins' : UNITS[l][n];
  if (n < 20) return TEENS[l][n - 10];
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (!u) return TENS[l][t];
  if (l === 'en') return `${TENS.en[t]}-${UNITS.en[u]}`;
  if (l === 'de') return `${UNITS.de[u]}und${TENS.de[t]}`;
  if (l === 'es') return t === 2 ? ES_VEINTI[u] : `${TENS.es[t]} y ${UNITS.es[u]}`; // veintitrés, cincuenta y siete
  if (l === 'cs' || l === 'tr' || l === 'uk') return `${TENS[l][t]} ${UNITS[l][u]}`; // padesát sedm, elli yedi
  if (l === 'sv') return `${TENS.sv[t]}${UNITS.sv[u]}`; // femtiosju
  return `${UNITS.nl[u]}${UNITS.nl[u].endsWith('e') ? 'ën' : 'en'}${TENS.nl[t]}`; // tweeëntwintig, drieëntwintig
}

/** 1..99 in French, the traditional spelling (hyphens under 100, "et un", "quatre-vingts"): "cinquante-sept",
 *  "vingt et un", "soixante et onze", "quatre-vingt-dix-neuf". */
function frUnder100(n) {
  if (n < 10) return UNITS.fr[n];
  if (n < 20) return TEENS.fr[n - 10];
  const t = Math.floor(n / 10);
  const u = t === 7 || t === 9 ? n - (t - 1) * 10 : n % 10; // 70..79 = 60 + 10..19, 90..99 = 80 + 10..19
  const tens = TENS.fr[t];
  if (u === 0) return t === 8 ? 'quatre-vingts' : tens;
  if (u === 1 && t !== 8 && t !== 9) return `${tens} et un`; // vingt et un .. soixante et un
  if (u === 11 && t === 7) return 'soixante et onze';
  return `${tens}-${u < 10 ? UNITS.fr[u] : TEENS.fr[u - 10]}`;
}

/** 1000..9999 in words, the way each language writes it (Taalunie: a space after "duizend"; German one word). */
export function numberWords(n, lang = 'nl') {
  const l = UNITS[lang] ? lang : 'nl';
  const th = Math.floor(n / 1000);
  const h = Math.floor((n % 1000) / 100);
  const rest = n % 100;
  if (l === 'en') {
    const parts = [`${UNITS.en[th]} thousand`];
    if (h) parts.push(`${UNITS.en[h]} hundred`);
    if (rest) parts.push(`and ${under100(rest, 'en')}`);
    return parts.join(' ');
  }
  if (l === 'fr') {
    const parts = [th === 1 ? 'mille' : `${UNITS.fr[th]} mille`]; // mille never takes an s
    if (h) parts.push(h === 1 ? 'cent' : `${UNITS.fr[h]} cent${rest ? '' : 's'}`); // deux cents, deux cent trois
    if (rest) parts.push(frUnder100(rest));
    return parts.join(' ');
  }
  if (l === 'es') {
    const parts = [th === 1 ? 'mil' : `${UNITS.es[th]} mil`];
    if (h) parts.push(h === 1 && !rest ? 'cien' : ES_HUNDREDS[h]); // cien, ciento tres
    if (rest) parts.push(under100(rest, 'es'));
    return parts.join(' ');
  }
  if (l === 'cs') return [csThousands(th), CS_HUNDREDS[h], rest ? under100(rest, 'cs') : ''].filter(Boolean).join(' '); // osm tisíc čtyři sta padesát sedm
  if (l === 'uk') return [ukThousands(th), UK_HUNDREDS[h], rest ? under100(rest, 'uk') : ''].filter(Boolean).join(' '); // вісім тисяч чотириста п’ятдесят сім
  if (l === 'tr') return [th === 1 ? 'bin' : `${UNITS.tr[th]} bin`, h ? (h === 1 ? 'yüz' : `${UNITS.tr[h]} yüz`) : '', rest ? under100(rest, 'tr') : ''].filter(Boolean).join(' '); // sekiz bin dört yüz elli yedi
  if (l === 'sv') { // åttatusen fyrahundrafemtiosju (one word for each group, a space after tusen, as Språkrådet allows)
    const tail = `${h ? `${UNITS.sv[h]}hundra` : ''}${rest ? under100(rest, 'sv') : ''}`;
    const head = th === 1 ? 'ettusen' : `${UNITS.sv[th]}tusen`;
    return tail ? `${head} ${tail}` : head;
  }
  if (l === 'de') return `${UNITS.de[th]}tausend${h ? `${UNITS.de[h]}hundert` : ''}${rest ? under100(rest, 'de') : ''}`;
  const head = `${th === 1 ? '' : UNITS.nl[th]}duizend`;
  const tail = `${h ? `${h === 1 ? '' : UNITS.nl[h]}honderd` : ''}${rest ? under100(rest, 'nl') : ''}`;
  return tail ? `${head} ${tail}` : head;
}

const ASK_NUMBER = {
  nl: (w) => `Welk getal is dit: ${w}?`,
  en: (w) => `Which number is this: ${w}?`,
  de: (w) => `Welche Zahl ist das: ${w}?`,
  fr: (w) => `Quel est ce nombre\u00a0: ${w}\u00a0?`,
  es: (w) => `¿Qué número es este: ${w}?`,
  cs: (w) => `Které číslo to je: ${w}?`,
  sv: (w) => `Vilket tal är det här: ${w}?`,
  tr: (w) => `Bu hangi sayı: ${w}?`,
  uk: (w) => `Яке це число: ${w}?`,
};

/** A number 2000..9999 with no zero digit (every part of it is said), written out in words. */
export function makeNumberQuestion(rand = secureRandom, lang = 'nl') {
  const digit = (lo) => lo + Math.floor(rand() * (10 - lo));
  const answer = digit(2) * 1000 + digit(1) * 100 + digit(1) * 10 + digit(1);
  const l = ASK_NUMBER[lang] ? lang : 'nl';
  return { text: ASK_NUMBER[l](numberWords(answer, l)), answer };
}

/** check(input) -> 'pass' | 'retry' (new question) | 'closed'. `kind`: 'sum' (the times sum in words) or
 *  'number' (a written-out number, makeNumberQuestion). */
export function createGate({ rand = secureRandom, maxTries = MAX_TRIES, lang = 'nl', kind = 'sum' } = {}) {
  const make = kind === 'number' ? makeNumberQuestion : makeQuestion;
  const valid = kind === 'number' ? /^\d{4}$/ : /^\d{1,3}$/; // the number: exactly its four digits
  let q = make(rand, lang);
  let wrong = 0;
  return {
    get question() {
      return q.text;
    },
    /** How many digits an answer can have (the field's maxLength). */
    digits: kind === 'number' ? 4 : 3,
    get triesLeft() {
      return maxTries - wrong;
    },
    check(input) {
      if (wrong >= maxTries) return 'closed';
      const s = String(input ?? '').trim();
      if (valid.test(s) && Number(s) === q.answer) return 'pass';
      wrong += 1;
      if (wrong >= maxTries) return 'closed';
      q = make(rand, lang);
      return 'retry';
    },
  };
}
