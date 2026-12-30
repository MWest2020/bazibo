# Français and Español: the app in French and Spanish

Mark, 15 Dec 2026: requests came in for French, Czech, Swedish and Spanish, maybe also Polish, Slovak and
Ukrainian; "laaghangend fruit eerst. proeflezers hebben we al (wel in januari pas)". The plan: French and
Spanish first, as previews on the acceptance site, built the way German step 1 was
([Deutsch](i18n-de.md)); the others later. Proofreaders read both in January.

## The flags

`'taal-fr'` and `'taal-es'` in `web/js/release.js`, one per language: `'test'` (previews) from 15 Dec 2026, `true` since
Mark's "Ja, ik spreek het niet. Mag live." (mail of 15 Dec 2026, evening, on #445); on bazibo.nl with the promote after
it. While a flag is off (and everywhere players are while it is `'test'`) nothing changes:
Settings shows no Français or Español button, a French or Spanish device gets the old fallback (English if the
device lists it, else Dutch), a saved or transferred `lang: 'fr'` / `'es'` is ignored and `?lang=fr` does nothing.
`availableLangs()` in `web/js/i18n.js` asks the flags (`LANG_FLAGS`), and Settings, `pickLang` and `?lang=` all
go through it. The kill switch works on them like on any flag.

To try it: Settings › Taal › Français or Español; or a French or Spanish browser; or `?lang=fr` /
`?lang=es` after the address.

## What is translated

Every string of the app: menus, the how-to cards, the parents' texts in Settings, the parental gate (the times
sum in words, "Combien font sept fois huit ?", "¿Cuánto es siete por ocho?", and Tafels' written-out number),
the offer and purchase texts, the end cards, every game's own words, Verhalen's stories and Dierenweetjes'
cards, the test build's badge and the brand's tagline. The French and Spanish strings sit at the end of each
strings file in their own `addStrings({ fr: …, es: … })` block. A missing key falls back to English, then Dutch
(the tests keep that from happening).

`npm test` (`tests/i18n-fr-es.test.js`) fails on a key missing in French or Spanish, a different `{placeholder}`,
the polite form (French "vous/votre/vos"; Spanish "usted/ustedes", "vosotros"), "wrong" or "lost" words, a soft
hyphen copied from Dutch, a long sentence left in Dutch, a French ? ! : ; without its non-breaking space or a
straight apostrophe, and a Spanish ? or ! without its ¿ or ¡. The smoke part `talen` (`tests/smoke.py talen`)
checks the flags off, then plays the app in each language on a fr-FR and an es-ES device under the real CSP: no
word sticks out of its box on the home screen, Settings, Over Bazibo, every game's first card and menu (at
320x568), the gate (answered in words), the offer and a win card (`shots/fr-*`, `shots/es-*`).

## What is hidden or left as it is

- **The word games** (Letters, Woordzoeker, Zweedse puzzel) have no tile in French or Spanish, and Slangetje's
  letter levels and Egeltje's word rounds are hidden inside those games: their words are Dutch or English, and a
  child learning to read would learn the wrong spelling (the same reasoning as German, `hiddenForLang` in
  `web/js/games.js`, `NO_WORDS_LANGS`). Egeltje's alphabet and counting gardens are the Dutch ones (the same 26
  letters). Their UI and clue strings are translated already. **French** has its own words since 16 Dec 2026, behind
  `'woorden-fr'` (`'test'`, `FR_WORDS_READY`): our own French lexicon with French letters (é è ê à ç ...), small
  letters, French clues ([French words](words-fr.md)). Spanish still waits (what it needs is at the end of that page).
- **The parents' pages** (privacy, terms, questions, roadmap, the website's game pages) are Dutch and English;
  French and Spanish link the English ones, like German. The home screen's search-engine address stays nl, en
  (`SEO_LANGS`), but since 17 Dec 2026 (Mark's mail) bazibo.nl/fr/ and /es/ (and /de/, /en/, /nl/) are real pages in
  their language, with hreflang for all five and a language picker ([search engines](seo.md#game-pages)). The
  website names the languages that are on (`siteLangs` in `tools/gen-site.mjs`, by the `taal-*` flags): every game
  page's `inLanguage` (the word games only nl, en), the teachers' pages ("Vijf talen") and `llms.txt`.
- **Kaartpuzzel**: the place names in French and Spanish (`web/games/kaart/names-fr.js`, `names-es.js`, by the
  English name; the English one where it is the same). A French or Spanish device gets no country pack of its
  own (there is no France or Spain map): the menu starts on the world; the Netherlands, the UK, the US and
  Germany can be picked. The facts about the Dutch provinces and German Länder are translated as facts about
  those places.
- **Afval sorteren** keeps the Dutch rules (styrofoam and the orange net with the rest), with neutral bin names
  (FR Cuisine et jardin / Papier / Emballages / Verre / Ordures ménagères; ES Restos orgánicos / Papel / Envases /
  Vidrio / Resto) and "Ici" / "Aquí" in the two explanations where France and Spain differ. The bins' colours in
  the pictures are the Dutch ones (orange for packaging, where Spain has yellow).
- **Klok kijken** says the time as French and Spanish schools teach it (`phraseFr`, `phraseEs` in
  `web/games/klok/time.js`): "trois heures et quart", "quatre heures moins le quart", "trois heures trente-sept",
  midi and minuit on the 24-hour clock; "las tres y cuarto", "las cuatro menos veinte", "las tres en punto",
  "las doce del mediodía". The parts of the day keep the app's four (night until 6, morning, afternoon from 12,
  evening from 18): French "de la nuit / du matin / de l'après-midi / du soir", Spanish "de la madrugada / de la
  mañana / de la tarde / de la noche" (Spain says "de la tarde" until about 20:00: a proofreader point).
- **Winkeltje and the website price**: "2,50 €", "3 €", "2,50 $" (the sign after the number, as in German).
- **Planeten**: a decimal comma; big numbers by `fr-FR` / `es-ES`.
- **School years**: no Dutch "groep" anywhere; ages instead ("vers 6 ans", "hacia los 6 años"). The age ranges of
  the levels are the Dutch curriculum's (SLO); the times tables and the clock follow French and Spanish practice
  closely enough, but no level claims to be French or Spanish curriculum.
- **Piano**'s Wilhelmus is "the anthem of the Netherlands"; Verhalen's Lage Landen shelf and Esopet are Dutch and
  Flemish folk tales, told as such ("aux Pays-Bas" / "(Países Bajos)" in their origin line).
- **The error card** of a start that failed (`web/js/herstart.js`) stays English for French and Spanish devices:
  it cannot ask the flags.

## Voorlezen

The read-aloud option uses the device's own voice (Web Speech, `web/js/voorlezen.js`): `SPEECH_LANG` has
`fr-FR` and `es-ES`, so on a device with a French or Spanish voice it reads the French or Spanish how-to cards
like any other language; without such a voice the buttons are not there, as for the others. No recorded audio.

## Tone and the glossary

Children from age 3: always **tu** / **tú** (also in the parents' texts, as German uses du), short, warm, simple.
Never "faux", "perdu", "incorrecto", "perdiste": "Regarde encore", "Presque !", "Mira otra vez", "¡Casi!". French
typography: a non-breaking space before ? ! : ; and inside « », the curly apostrophe. Spanish: Spain's Spanish as
the base (ordenador, puzle, patata), avoiding vosotros. Choices the proofreaders may change are marked *.

| Nederlands | English | Français | Español |
|---|---|---|---|
| Volledige versie | Full version | Version complète | Versión completa |
| Instellingen | Settings | Réglages | Ajustes |
| Oké | OK | OK | Vale* |
| Terug / Later / Annuleren | Back / Later / Cancel | Retour / Plus tard / Annuler | Atrás / Más tarde / Cancelar |
| Nog een keer | Again | Encore | Otra vez |
| Leren / Boekenplank / Puzzels / Bordspellen / Creatief / Actie | Learning / Bookshelf / Puzzles / Board games / Creative / Action | Apprendre / Bibliothèque* / Casse-têtes* / Jeux de société / Créer* / Action | Aprender / Biblioteca* / Puzles* / Juegos de mesa / Crear* / Acción |
| Geen reclame. Nooit. | No ads. Ever. | Sans pub. Jamais. | Sin anuncios. Nunca. |
| Voor ouders | For parents | Pour les parents | Para madres y padres* |
| Vraag een volwassene | Ask a grown-up | Demande à un adulte | Pide ayuda a un adulto |
| Voortgang overzetten | Move progress | Transférer la progression | Pasar el progreso |
| de computer | the computer | l'ordinateur | el ordenador |
| Goed zo! / Kijk nog eens | Well done! / Look again | Bravo ! / Regarde encore | ¡Muy bien! / Mira otra vez |

### Game names

| id | Nederlands | Français | Español |
|---|---|---|---|
| bubbels | Bubbels schieten | Tir aux bulles* | Dispara burbujas* |
| kleuren | Kleurplaten | Coloriages | Colorear |
| aankleden | Aankleden | Habillage | Vestir |
| afval | Afval sorteren | Trier les déchets | Separar la basura |
| voeren | Dieren voeren | Nourrir les animaux | Dar de comer a los animales |
| wiebijwie | Wie hoort bij wie? | Qui va avec qui ? | ¿Quién va con quién? |
| geluiden | Boerderijgeluiden | Les bruits de la ferme | Sonidos de la granja |
| moestuin | Moestuin | Potager | Huerto |
| trekker | Trekkerroute | Chemin du tracteur | Ruta del tractor |
| reis | Verhaalreis | Voyage conté | Viaje de cuentos |
| eieren | Eieren rapen | Ramasser les œufs | Recoger los huevos |
| baghchal | Tijgers en geitjes | Tigres et chèvres | Tigres y cabras |
| beweeg | Beweegdisco | Bouge et danse* | Muévete y baila* |
| blokken | Blokkenregen | Pluie de blocs | Lluvia de bloques |
| glijhockey | Glijhockey | Hockey glisse | Hockey deslizante |
| flipperkast | Flipperkast | Flipper (la bille, les couloirs) | Pinball (la bola, los carriles) |
| rusttafel | Rusttafel | Table calme | Mesa tranquila |
| dammen | Dammen | Dames | Damas |
| dj | DJ-set | Platines DJ | Mesa de DJ |
| doolhof | Egeltje | Petit hérisson | Ericito |
| drums | Drumstel | Batterie | Batería |
| ganzen | Ganzenbord | Jeu de l'oie | Juego de la oca |
| gevoelens | Gevoelens | Émotions | Emociones |
| kaart | Kaartpuzzel | Carte en puzzle* | Puzle de mapas |
| kamertje | Kamertje verhuren | Jeu des petits carrés | Puntos y cajas |
| kangoeroe | Kangoeroe op de getallenlijn | Sauts de kangourou | Saltos de canguro |
| kermis | Kleurenkermis | Fête des couleurs | Feria de colores |
| keuken | Keukentje | Petite cuisine | Cocinita |
| klok | Klok kijken | Lire l'heure | Leer la hora |
| kralen | Kralenketting | Collier de perles | Collar de cuentas |
| kwartet | Kwartet | Jeu des familles* | Juego de las familias* |
| lachspiegel | Lachspiegel | Miroir rigolo | Espejo divertido |
| legpuzzel | Legpuzzel | Puzzle | Puzle |
| schuif | Schuifpuzzel | Taquin | Puzle deslizante |
| stapeltjes | Tegeltjes | Tuiles | Fichas |
| verschillen | Zoek de verschillen | Jeu des différences | Busca las diferencias |
| memory | Paartjes | Paires (never "Memory") | Parejas |
| mollen | Mollentuin | Jardin des taupes | Jardín de topos |
| groei | Groeitegels | Tuiles qui poussent | Fichas que crecen |
| papegaai | Papegaai | Perroquet | Loro |
| planeten | Planeten | Planètes | Planetas |
| schaak | Schaken | Échecs | Ajedrez |
| schenken | Limonade | Limonade | Limonada |
| slang | Slangetje | Petit serpent | Serpiente |
| sps | Steen, papier, schaar | Pierre, feuille, ciseaux | Piedra, papel o tijera |
| tafels | Tafels | Tables de multiplication | Tablas de multiplicar |
| tekenen | Tekenen | Dessin | Dibujar |
| treintje | Treintje | Petit train | Trenecito |
| codeer | Code | Code | Código |
| puntjes | Verbind de puntjes | Relie les points | Une los puntos |
| elastiek | Elastiekjesbord | Planche à élastiques (picots) | Tablero de gomas (clavijas) |
| tuintje | Mijn tuintje | Mon jardin | Mi jardín |
| verf | Verf mengen | Mélanger les couleurs | Mezclar colores |
| verhalen | Verhalen | Histoires | Cuentos |
| verstop | Verstoppertje | Cache-cache | Escondite |
| vier | Vier op een rij | Quatre à la suite (never "Puissance 4") | Cuatro en raya (never "Conecta 4") |
| weetjes | Dierenweetjes | Fiches animaux* | Curiosidades animales* |
| uitleg | Zo zit dat | Comment ça marche | Así funciona |
| winkel | Winkeltje | Petite boutique | Tiendita |
| xylofoon | Xylofoon | Xylophone (the metal one: Métallophone) | Xilófono (the metal one: Metalófono) |
| woordzoeker / zweeds / letters | (hidden) | Mots cachés / Mots fléchés en images / Lettres | Sopa de letras / Crucigrama con dibujos / Letras |

Disco's friends: Blokje = Cubi* / Cubito*, Bol = Boule* / Bola*, Punt = Pointu* / Picudo*.

### Grammar in the games that build sentences

Where a sentence is put together from parts, the frames are written so articles and agreement hold for every
item (as German did): Keukentje, Winkeltje and Kleurenkermis carry the article in the item's own string; the
feelings in Gevoelens are nouns (la joie, la tristesse; alegría, tristeza), so nothing has to agree with
Boule/Bola or Cubi; Kralenketting's beads are feminine nouns with feminine colours (perle ronde bleue);
Planeten's French frames never put "de" or "que" before a name that starts with a vowel (Io, Europe, Uranus).

## For the proofreaders (January), first

1. The game names and section names marked * above, and "Vale" for OK.
2. The parents' texts in **tu** / **tú** (the gate, the offer, the code, Voortgang overzetten): fine, or "vous" /
   "usted" there?
3. The sentence-building games: Keukentje, Winkeltje, Kleurenkermis, Gevoelens, Kralenketting, Verstoppertje
   (Spanish "¿Dónde está…?"), Schaken (Blanc/Noir, Blancas/Negras).
4. Klok kijken: the time phrases and the parts of the day (Spanish "de la noche" from 18:00).
5. Afval sorteren: the bin names, and the rules that are Dutch.
6. Verhalen and Dierenweetjes: the stories and fact cards as read-aloud texts for a 5-year-old.
7. The purchase texts: plain, no pressure on the child, the price written right.

## Not yet

- Word lists for the word games (per language, like German step 2).
- The parents' pages in French and Spanish (German step 3); the website's language pages are there (17 Dec 2026).
- The store listings in French and Spanish (German step 4).
- Recorded read-aloud (Voorlezen uses the device's voice only).
- A France or Spain map pack in Kaartpuzzel; French/Spanish waste rules in Afval sorteren.
