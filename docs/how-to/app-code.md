# Unlock the Android app with a code from the website

Use this when a parent has a Bazibo code from bazibo.nl (`BZB1.…`, from the mail or the page after
paying) and wants the full version in the **Android app**. The usual case is a device where Google
Play cannot buy or restore, such as a child's **restricted profile**. A restricted profile is linked
to the parent's Google account, but has no Google Play and no browser.

How it works and why it is allowed: [Full version › The code in the Android app](../reference/full-version.md#the-code-in-the-android-app).

## What the parent needs

- The Android app from Google Play, version 1.17 or later (the first with code entry; the website,
  the terms and the code mail name 1.17, so that release must be 1.17.0, see
  [Releasing](../release.md)).
- The code, in one of these forms:
  - the QR code in the code mail, or on the page shown after paying, on another screen such as the
    parent's phone;
  - the code itself as text (114 characters, starting with `BZB1.`);
  - the mail's link (`https://bazibo.nl/#unlock=…`), pasted whole.
- On a restricted profile, the camera must be allowed for Bazibo if they want to scan.

The iOS app takes a code only from the version built with the release flag `'app-code-ios'` on (issue #163,
planned as 1.19), in Settings only: [the code in the iOS app](ios.md#the-code-in-the-ios-app-163).

## Where each purchase works

| Bought | Works | Does not work |
| --- | --- | --- |
| On the website (a `BZB1.` code, €1) | Every up-to-date browser in the family (Safari 17+, Chrome/Edge 137+, Firefox 129+), up to 10 devices; the Android app from version 1.17 (Settings › "Al een code?"); with `'app-code-ios'` the iPhone and iPad app from version 1.19 (Settings only, iOS 17+) | The iPhone and iPad app before that |
| On Google Play (€1) | The app on every Android device with the same Google account ("Aankoop herstellen") | The browser, iPhone and iPad |
| On the App Store (€0,99) | The app on every iPhone and iPad with the same Apple account ("Aankoop herstellen") | The browser, Android |

The website advises a family who mostly plays in the app to buy in the app (Google Play or the App
Store), and calls the code the way to play in the browser (Mark, 13 Dec 2026; website only:
[Buying in the app first](../reference/full-version.md#buying-in-the-app-first)).

Parents see the same table on the terms page ([Voorwaarden](../../web/nl/voorwaarden/index.html#waar-werkt),
[Terms](../../web/en/terms/index.html#where-it-works)); the website row there is web-only. The
website's card before paying, the code mail and the claim page say it in one line.

## Steps for the parent

On the device and profile the child plays on:

1. Open Bazibo.
2. Tap the gear (Instellingen / Settings).
3. Under "Volledige versie", tap **"Al een code? Vul hem hier in"** ("Already have a code? Enter it
   here").
4. Answer the question for parents (a multiplication written in words).
5. Do one of these:
   - tap **"Scan de QR-code"** and hold the camera to the QR code in the mail, on the other screen;
   - type or paste the code into the field and tap **"Ontgrendelen"**.
6. "Gelukt! Alles is open." The full version stays open after a restart and offline.

The same link sits under the offer card ("Volledige versie") that appears at the end of a free part
(Android only; on iPhone and iPad only Settings has it).
If Google Play cannot be reached, the offer shows **"Code invullen"** instead of the buy button.

## When it does not work

| The app says | Why | What to do |
| --- | --- | --- |
| "Deze code klopt niet. Kijk of je de hele code hebt gekopieerd." | Part of the code is missing or changed | Scan the QR code instead, or paste the whole link from the mail |
| "Deze code is ingetrokken…" | The code is in `web/js/revoked.js` | Check with Mark why; a mistake needs a PR that takes it off the list and a new app release |
| "Dit apparaat kan de code nog niet controleren…" | Android System WebView is older than 137 (no Ed25519 in WebCrypto) | On the main profile, update "Android System WebView" in Google Play, then try again |
| No "Al een code?" in Settings | An app version from before this change, or the full version is already open | Update the app on the main profile through Google Play |
| "Deze code is al op 10 apparaten gebruikt…" | Only with the device count on (#174): the code has been used in 10 browsers or apps already | Check the code id with `netnl-admin bazibo show` (homelab runbook `bazibo-nl`); a family with more devices can get a second code from Mark |

The code works on the device without our server: the signature and the revocation list are checked
in the app. From the store version with the release flag `'app-code-tellen'` on (issue #174, Mark
10 Dec 2026) the app also counts the code once, like the website: one message to our server with the
code and a random install number, nothing about the child or the device. A code works on at most 10
devices (browsers and apps together). Without internet the code opens anyway and the app counts it
once more at a later start; the parent never waits for our server. Details:
[the device count in the app](../reference/full-version.md#the-device-count-in-the-app-174).
A parent who lost the code can get their claim link again (homelab runbook `bazibo-nl`).

## For support

Send the parent the steps above once the Android version with code entry is live in Play
production, not before. Google Play's policy is about what the app shows; a reply by mail to a
parent who has already paid on the website is outside the app.
