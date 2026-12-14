// Parental gate: an adult question before buying, restoring or leaving the app. Google's
// Families policy and Apple's Kids category both ask for one. The sum is written out in words
// ("zeven keer acht", "seven times eight", "sieben mal acht"), so a child who cannot read yet cannot even see what is asked, and the
// answer is typed, so tapping around never gets through. Every wrong answer brings a new
// question; after MAX_TRIES wrong answers the gate closes.

export const MAX_TRIES = 3;
const WORDS = {
  nl: ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'],
  de: ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'],
};
const ASK = {
  nl: (a, b) => `Hoeveel is ${a} keer ${b}?`,
  en: (a, b) => `What is ${a} times ${b}?`,
  de: (a, b) => `Wie viel ist ${a} mal ${b}?`,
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
};
const TEENS = {
  nl: ['tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'],
  en: ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'],
  de: ['zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'],
};
const TENS = {
  nl: ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'],
  en: ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'],
  de: ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'],
};

/** 1..99 in words: "zevenenvijftig" (tweeëntwintig, drieëntwintig), "fifty-seven", "siebenundfünfzig". */
function under100(n, l) {
  if (n < 10) return l === 'de' && n === 1 ? 'eins' : UNITS[l][n];
  if (n < 20) return TEENS[l][n - 10];
  const t = Math.floor(n / 10);
  const u = n % 10;
  if (!u) return TENS[l][t];
  if (l === 'en') return `${TENS.en[t]}-${UNITS.en[u]}`;
  if (l === 'de') return `${UNITS.de[u]}und${TENS.de[t]}`;
  return `${UNITS.nl[u]}${UNITS.nl[u].endsWith('e') ? 'ën' : 'en'}${TENS.nl[t]}`; // tweeëntwintig, drieëntwintig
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
  if (l === 'de') return `${UNITS.de[th]}tausend${h ? `${UNITS.de[h]}hundert` : ''}${rest ? under100(rest, 'de') : ''}`;
  const head = `${th === 1 ? '' : UNITS.nl[th]}duizend`;
  const tail = `${h ? `${h === 1 ? '' : UNITS.nl[h]}honderd` : ''}${rest ? under100(rest, 'nl') : ''}`;
  return tail ? `${head} ${tail}` : head;
}

const ASK_NUMBER = {
  nl: (w) => `Welk getal is dit: ${w}?`,
  en: (w) => `Which number is this: ${w}?`,
  de: (w) => `Welche Zahl ist das: ${w}?`,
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
