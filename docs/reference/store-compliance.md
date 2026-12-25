# Store compliance: one code for all our apps

Mark, 16 Dec 2026: "Straks moet een aankoop overal onze apps kunnen vrijgeven, zolang het niet in
strijd is met de T&C van de stores." This page says why the cross-app code (a purchase in any of our
apps or on the website unlocks all of them; 10 devices in the app it was bought for, 3 in each other
app) fits Google Play's and Apple's rules, and which lines the apps must not cross. Policy texts
checked on 16 Dec 2026; check them again before a flag goes live.

The issuer side (store-claim, home app, device limits) is in internetnl-cli
`docs/reference/bazibo-store-claim.md`; the app side in Bazibo's [full version](full-version.md) and
[app code](../how-to/app-code.md) pages, and Zirabo's `docs/design.md`.

## What we do

1. **Inside an app, the only way to buy is the store's own in-app purchase** (Google Play Billing,
   Apple In-App Purchase): `unlock_all` (Bazibo), `full_unlock` (Zirabo).
2. **A code bought elsewhere may open the app** (web/Stripe, or a purchase in our other app): the
   code entry ("Al een code?") and the activation call.
3. **A store buyer may get their code** to use on the website and on other devices ("Mijn code voor
   de website en andere apparaten"): the app sends only the store's purchase proof; the issuer checks
   it with the store and returns one code per order.
4. **No price, link, button or text inside the apps that leads to buying anywhere else.** The code
   card names where the code works ("the website", "Zirabo"), never where or for how much to buy.
   No anchor to bazibo.nl on the code cards. Buying on the web is only mentioned outside the apps
   (website, mail). One exception on Mark's word (#540, mail of 25 Dec 2026, 11:26: "Link. Zeker. Zit toch achter
   ouderslot."; flag `'app-code-link'`): where a code is (rule 6), "Zie welke apps" opens westerweel.work/code/, behind
   the parental gate. That page names our apps' websites, where the code is sold, so a reviewer may still read it as a
   link to another payment method (Play Payments policy section 4, Apple 3.1.1(a); on iOS also 3.1.3(b), and a Kids
   Category app cannot use Apple's external purchase link entitlement): if a review refuses it, the remedy is the flag
   `false` on `main` and a new store build (the apps carry `web/` inside the package, so promote's `kill=` does not
   reach them), and later an app version of the page without websites or prices.
5. In the apps, the code cards, the store-claim button, "forget devices" and (with `'app-code-link'`) the link to the
   code page sit behind the parental
   gate (required by Apple 1.3 for links and purchases; on Android a choice of ours that Google's
   Families policy does not demand in this form, kept for one behaviour on both).
6. **Cross-app and website wording only after a code is in.** Before a code is entered or a
   purchase made (the paywall, the "Al een code?" field itself) the apps say nothing about where
   else a code comes from or works; the "10 in Bazibo, 3 in each other app" lines and "Deze
   Bazibo-code werkt op 3 apparaten in Zirabo" appear only on the card of an entered or claimed
   code and on the limit message. That keeps them out of reach of "messaging … that lead users to
   other payment methods" (Play section 4) and "encourage users to use a purchasing method other
   than in-app purchase" (Apple 3.1.3).
7. **The limits are for codes only.** The store's own purchase and "Aankoop herstellen" (restore)
   are never counted or limited: a Play or App Store buyer keeps the full version on every device of
   their store account however many code devices there are, and a revoked code never relocks a
   store purchase.

## Google Play

- **Payments policy** (support.google.com/googleplay/android-developer/answer/9858738), section 2:
  in-app purchases of digital content "must use Google Play's billing system for those transactions
  unless Section 3, 8, or 9 applies." We sell the full version in the app only through Play Billing.
- Section 4: "apps may not lead users to a payment method other than Google Play's billing system",
  including "In-app webviews, buttons, links, messaging, advertisements, or other calls to action."
  Hence rule 4: no link, price or call to action for the web purchase inside the apps. (Sections 8
  and 9, alternative billing and external offers, need enrolment; we do not use them.)
- **Understanding the Payments policy** (answer/10281818), "consumption-only": "Google Play allows
  any app to be consumption-only, even if it is part of a paid service", e.g. "a user could log in when
  the app opens and access content paid for somewhere else." Our apps are not consumption-only (they
  sell through Play Billing too), but the principle that content paid for elsewhere may be accessed
  in the app is the same; what Play forbids is leading users to the other payment, not honouring it.
  The same page: no direct link to "a webpage that could lead to an alternate payment method";
  "Outside of your app, you are free to communicate with your users about alternative purchase
  options" (the mail, the website).
- Giving a Play buyer a code for other platforms is not restricted by the policy: it governs how
  users pay inside the app, not what a purchase gives outside it.
- Refunds: a refunded or voided Play order's code is revoked (Voided Purchases API, daily on the
  issuer: `netnl-admin bazibo store-voided`), and no code is given before the app has acknowledged
  the purchase.
- Data safety: the store-claim call sends the purchase token and product id to our server (purpose:
  issuing the code; not linked to the child, no account). The activation and "forget devices" send
  the code and a random install id made by the app (never a hardware or advertising id), already
  declared for `'app-code-tellen'`. Play's Data safety form must say so
  **before** `'app-code-ophalen'` goes live (`store/forms.md`).

## Apple App Store

- **3.1.1 In-App Purchase**: "If you want to unlock features or functionality within your app, (by
  way of example: … unlocking a full version), you must use in-app purchase. Apps may not use their
  own mechanisms to unlock content or functionality, such as license keys …" The iOS app therefore
  sells the full version through In-App Purchase, and takes a code only together with that (flag
  `'app-code-ios'`, as it already does), under 3.1.3(b).
- **3.1.3(b) Multiplatform Services**: "Apps that operate across multiple platforms may allow users
  to access content, subscriptions, or features they have acquired in your app on other platforms or
  your web site, including consumable items in multi-platform games, provided those items are also
  available as in-app purchases within the app." The full version is also an in-app purchase in every
  iOS app that takes a code; giving an App Store buyer their code for our other platforms is the same
  multiplatform access in the other direction. This is our reading, not a quoted rule: 3.1.3(b)
  speaks of access on "other platforms or your web site"; a code that also opens our *other* apps
  goes a step further. Conditions we keep so it stays defensible: every iOS app that takes a code
  sells the same full version as an in-app purchase (so a future Zirabo iOS app needs its own IAP
  before it takes codes), no steering (rules 4 and 6), and App Review sees the code field in review
  notes. If Review objects, the fallback is iOS apps that only take a code bought in that same app
  or on the web.
- **Family Sharing**: a family member's transaction (`inAppOwnershipType` `FAMILY_SHARED`) gets no
  code of its own and a `REVOKE` for it never revokes the purchaser's code; the purchaser's code is
  theirs to share.
- **3.1.3 intro / 3.1.1(a)**: apps "cannot, within the app, encourage users to use a purchasing
  method other than in-app purchase" and, outside the United States storefront, may not include
  "buttons, external links, or other calls to action that direct customers to purchasing mechanisms
  other than in-app purchase." "Developers can send communications outside of the app to their user
  base about purchasing methods other than in-app purchase." Hence rule 4 for every storefront (we do
  not use the US exception).
- **1.3 Kids Category**: "These apps must not include links out of the app, purchasing opportunities,
  or other distractions to kids unless reserved for a designated area behind a parental gate." Rule 5.
- App Privacy: like Play's Data safety, update before the store-claim flag goes live (purchase
  transaction id sent to our server; `PrivacyInfo.xcprivacy` if a new data type applies).
- Refunds: App Store Server Notifications V2 (`REFUND`, `REVOKE`) revoke the order's code; the URL
  is set in App Store Connect (see the issuer docs).

## Fair-use limit, said plainly

Both stores expect clear terms for what a purchase gives. Everywhere a code is shown (code entry,
code card, purchase mail, claim page, FAQ, terms, privacy) the same sentence: "Werkt op 10 apparaten
in Bazibo. In onze andere apps op 3 apparaten per app. Je kunt oude apparaten zelf weghalen." (EN, DE, FR, ES alongside), and in another app "Deze Bazibo-code werkt op 3 apparaten in
Zirabo." A code used on 50 devices in all is switched off (abuse), as the terms say.

## Not done / to check before live

- Play Data safety and App Store App Privacy updated for the store-claim call.
- Apple In-App Purchase key for the issuer, and the notification URL in App Store Connect.
- Re-read the policy pages above on the day a flag goes live; they change (Apple's 3.1.1(a) changed
  for the US in 2025).
