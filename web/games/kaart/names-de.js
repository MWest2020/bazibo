// Kaartpuzzel's place names in German (release flag 'taal-de', docs/reference/i18n-de.md): the map
// packs (tools/gen-kaart.mjs) carry Dutch and English names; German takes its own name from here,
// by the English one, and the English name where German says it the same (Paris, Texas, Utrecht).
// The names as German schools and the Auswärtiges Amt write them.
import { FR_NAMES } from './names-fr.js';
import { ES_NAMES } from './names-es.js';

export const DE_NAMES = Object.freeze({
  // continents and oceans
  Europe: 'Europa',
  Asia: 'Asien',
  Africa: 'Afrika',
  'North America': 'Nordamerika',
  'South America': 'Südamerika',
  Oceania: 'Ozeanien',
  Antarctica: 'Antarktis',
  'Pacific Ocean': 'Pazifischer Ozean',
  'Atlantic Ocean': 'Atlantischer Ozean',
  'Indian Ocean': 'Indischer Ozean',
  'Arctic Ocean': 'Nordpolarmeer',
  'Southern Ocean': 'Südlicher Ozean',
  // Europe
  Albania: 'Albanien',
  Austria: 'Österreich',
  Belgium: 'Belgien',
  'Bosnia and Herzegovina': 'Bosnien und Herzegowina',
  Bulgaria: 'Bulgarien',
  Croatia: 'Kroatien',
  Cyprus: 'Zypern',
  Czechia: 'Tschechien',
  Denmark: 'Dänemark',
  Estonia: 'Estland',
  Finland: 'Finnland',
  France: 'Frankreich',
  Germany: 'Deutschland',
  Greece: 'Griechenland',
  Hungary: 'Ungarn',
  Iceland: 'Island',
  Ireland: 'Irland',
  Italy: 'Italien',
  Latvia: 'Lettland',
  Lithuania: 'Litauen',
  Luxembourg: 'Luxemburg',
  Moldova: 'Moldau',
  Netherlands: 'Niederlande',
  'North Macedonia': 'Nordmazedonien',
  Norway: 'Norwegen',
  Poland: 'Polen',
  Romania: 'Rumänien',
  Russia: 'Russland',
  Serbia: 'Serbien',
  Slovakia: 'Slowakei',
  Slovenia: 'Slowenien',
  Spain: 'Spanien',
  Sweden: 'Schweden',
  Switzerland: 'Schweiz',
  'United Kingdom': 'Vereinigtes Königreich',
  // the capitals of Europe
  Vienna: 'Wien',
  Brussels: 'Brüssel',
  Nicosia: 'Nikosia',
  Prague: 'Prag',
  Copenhagen: 'Kopenhagen',
  Athens: 'Athen',
  Reykjavik: 'Reykjavík',
  Rome: 'Rom',
  Warsaw: 'Warschau',
  Lisbon: 'Lissabon',
  Bucharest: 'Bukarest',
  Moscow: 'Moskau',
  Belgrade: 'Belgrad',
  Kyiv: 'Kyjiw',
  // the Netherlands
  'North Brabant': 'Nordbrabant',
  'South Holland': 'Südholland',
  'North Holland': 'Nordholland',
  'The Hague': 'Den Haag',
  // the United Kingdom
  Scotland: 'Schottland',
  'Northern Ireland': 'Nordirland',
  // Germany (release flag kaart-de): the Länder and capitals as Germany writes them
  'Mecklenburg-Western Pomerania': 'Mecklenburg-Vorpommern',
  'Lower Saxony': 'Niedersachsen',
  'Saxony-Anhalt': 'Sachsen-Anhalt',
  'North Rhine-Westphalia': 'Nordrhein-Westfalen',
  Hesse: 'Hessen',
  Thuringia: 'Thüringen',
  Saxony: 'Sachsen',
  'Rhineland-Palatinate': 'Rheinland-Pfalz',
  Bavaria: 'Bayern',
  Hanover: 'Hannover',
  Munich: 'München',
  // the United States (German keeps the English names, but for one)
  California: 'Kalifornien',
});

const BY_EN = { de: DE_NAMES, fr: FR_NAMES, es: ES_NAMES };
/** A region's or a point's name in `lang`: its own field for Dutch and English; German, French and Spanish from
 *  their table by the English name, else the English name. */
export const nameIn = (x, lang) => (BY_EN[lang] ? BY_EN[lang][x.en] ?? x.en : x[lang] ?? x.nl);
