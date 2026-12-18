# Bazibo voor hardwarepartners / Bazibo for hardware partners

Eén pagina per taal voor een partner die Bazibo vooraf op zijn apparaten zet.
One page per language for a partner who preloads Bazibo on their devices.
[Nederlands](#nederlands) · [English](#english)

## Nederlands

**Wat Bazibo is.** Een verzameling van 44 rustige speel- en leerspelletjes vanaf 3 jaar, voor
kinderen van alle leeftijden: leren, puzzels, bordspellen, creatief en actie. In het Nederlands, Engels en Duits (de app
volgt de taal van het apparaat; de woordspelletjes zijn er nog niet in het Duits). Geen reclame,
geen tracking, geen account, en alles werkt offline. Ongeveer 5 MB. Meer:
[bazibo.nl](https://bazibo.nl/) en de [perspagina](https://westerweel.work/bazibo-pers/).

**Wat de partnerversie is.** Een eigen Android-app (APK, pakketnaam
`work.westerweel.bazibo.partner`) met de volledige versie ingebouwd: alle spelletjes en alle
niveaus zijn open, er is niets te kopen. De app werkt zonder Google Play en zonder
Google-diensten, heeft na installatie geen internet nodig en vraagt geen account.

**Privacybelofte.** Bazibo verzamelt geen gegevens en verstuurt niets. De voortgang van het kind
staat alleen op het apparaat. De app doet zelf geen netwerkverzoeken; een link voor ouders zit
achter een ouderslot en opent de browser van het apparaat. Camera en microfoon zijn optioneel
(bijvoorbeeld een QR-code scannen bij Voortgang overzetten, je stem opnemen bij Papegaai): de app vraagt er pas
om bij gebruik, en beeld en geluid worden niet bewaard en niet verstuurd. De partner houdt die
belofte heel:

- geen analytics, reclame of SDK's toevoegen, ook niet om de app heen gericht op Bazibo;
- de app niet wijzigen, hernoemen, opnieuw inpakken of opnieuw ondertekenen.

**Vooraf installeren.**

- Android 7.0 (API 24) of nieuwer, met Android System WebView (onderdeel van AOSP). Apparaten
  zonder Google Play krijgen geen WebView-updates via Play: geef ons de WebView-versie van uw
  image door, dan controleren wij de app daarop. Minimaal WebView 105 (Chromium 105, uit 2022);
  op een oudere WebView kloppen een paar schermen niet.
- Zet de APK als gewone app op het apparaat (bijvoorbeeld `adb install bazibo-partner-<partner>.apk` of uw
  eigen provisioning), of als systeemapp in het image. De app heeft geen bijzondere of
  systeemrechten nodig.
- Camera en microfoon hoeven niet vooraf te worden toegekend; een apparaat zonder camera of
  microfoon kan de app gewoon installeren.

**Updates.** Wij leveren nieuwe APK's, ondertekend met dezelfde sleutel en met een hoger
versienummer. Over de oude versie heen installeren (`adb install -r`, of een image-update) houdt
de voortgang van het kind. De app verwijderen of het apparaat terugzetten naar de
fabrieksinstellingen wist de voortgang: die staat nergens anders. Er komt een nieuwe APK met elke
nieuwe versie van Bazibo in Google Play en de App Store, met hetzelfde versienummer (1.19.0 in de
winkels is 1.19.0 voor u). Wanneer u een update op uw apparaten zet, spreken we samen af.

**Support.** Ouders mailen naar hallo@bazibo.nl.

**Licentie.** Volgens het contract. De partnerversie is alleen voor de apparaten van de partner
en mag daarbuiten niet worden verspreid. Dat gaat over deze ondertekende partnerversie en de naam
en het merk Bazibo; de broncode zelf is open source (MIT). Elke partner krijgt een eigen APK, met de
naam van de partner onder Over Bazibo; wij houden bij welke APK aan wie is geleverd. De app leest
daarvoor niets van het kind en stuurt niets.

## English

**What Bazibo is.** A collection of 44 calm play-and-learn games from age 3, for kids of all ages:
learning, puzzles, board games, creative and action. In Dutch, English and German (the app follows
the device's language; the word games are not in German yet). No ads, no tracking, no account, and
everything works offline. About 5 MB. More: [bazibo.nl](https://bazibo.nl/) and the
[press page](https://westerweel.work/en/bazibo-press/).

**What the partner build is.** A separate Android app (APK, package name
`work.westerweel.bazibo.partner`) with the full version built in: every game and every level is
open, and there is nothing to buy. It works without Google Play and without Google services, needs
no internet after installation and asks for no account.

**The privacy promise.** Bazibo collects no data and sends nothing. The child's progress stays on
the device only. The app itself makes no network requests; a link for parents sits behind a
parental gate and opens the device's browser. Camera and microphone are optional (for example scanning a QR
code in Voortgang overzetten / move progress, recording your voice in Parrot): the app asks only
when they are used, and pictures and sound are neither kept nor sent. The partner keeps that
promise whole:

- no analytics, ads or SDKs added, nor anything around the app that targets Bazibo;
- the app is not modified, renamed, repackaged or re-signed.

**Preloading.**

- Android 7.0 (API 24) or later, with Android System WebView (part of AOSP). Devices without
  Google Play get no WebView updates through Play: tell us the WebView version of your image and
  we check the app against it. At least WebView 105 (Chromium 105, from 2022); on an older WebView a
  few screens are not right.
- Install the APK as a normal app (for example `adb install bazibo-partner-<partner>.apk` or your own
  provisioning), or as a system app in the image. The app needs no special or system permissions.
- Camera and microphone need not be granted in advance; a device without a camera or a microphone
  can install the app as usual.

**Updates.** We deliver new APKs, signed with the same key and with a higher version number.
Installing over the old version (`adb install -r`, or an image update) keeps the child's progress.
Removing the app or a factory reset wipes the progress: it is stored nowhere else. A new APK comes
with every new version of Bazibo in Google Play and the App Store, with the same version number (1.19.0
in the stores is 1.19.0 for you). When you put an update on your devices is by agreement.

**Support.** Parents mail hallo@bazibo.nl.

**Licence.** As set out in the contract. The partner build is for the partner's own devices only
and may not be redistributed outside them. That covers this signed partner build and the Bazibo
name and brand; the source code itself is open source (MIT). Each partner gets an APK of its own,
with the partner's name under About Bazibo; we keep a record of which APK went to whom. For that the
app reads nothing of the child and sends nothing.

---

For us (internal): how the partner APK is built, signed and released is in
[the partner APK](partner-apk.md).
