# Android vitals: crashes and ANRs

What Google Play's Android vitals say about the Android app, what we found behind them, and what we changed. Data
comes from the Play Developer Reporting API (`playdeveloperreporting` v1beta1) with the Play service account, read
only; nothing is collected in the app itself (no crash reporter, no analytics: the hard rules). The weekly check is
`bazibo-vitals` in the dotfiles (a systemd user timer), which writes the rates per version and new top issues into
the digest notes.

## Play's thresholds

Play's "bad behaviour" thresholds, on the 28-day user-weighted rate: user-perceived crash rate **1.09%**, user-perceived
ANR rate **0.47%** (overall); **8%** on any single device model. Above them Play may show a warning on the store
listing and rank the app lower. The weekly check flags an impediment at 80% of a threshold.

## The investigation of 28 December 2026

Mark's question (mail of 27 Dec 2026): Play Console showed three clusters under "Problemen die van invloed zijn op de
meeste gebruikers". Data for 29 Nov to 26 Dec 2026 (Play's freshness that day).

- **Overall, well under the thresholds**: crash rate 0.21%, ANR rate 0.07% (28-day user-weighted; about 300 to 1000
  users a day). 35 error reports from 28 issues in four weeks (32 of them readable through the API).
- **Nearly all of it is one path.** Of the 32 readable reports, 23 are in Android's RenderThread while it draws
  the WebView (`libhwui` → `WebViewFunctor::drawGl` → `libwebviewchromium_plat_support` `draw_gl` → WebView) or in
  the Qualcomm **Adreno** GPU driver under it, and 4 more in WebView's own native code:
  - `libGLESv2_adreno.so` / `libgsl.so` SIGSEGV / SIGABRT (18 reports; the SIGABRT is `scudo` finding a corrupt heap
    block freed inside the driver): the GPU driver crashes while it draws the WebView's frame.
  - `libwebviewchromium.so` SIGTRAP (3 reports, all on a Samsung Galaxy Tab A9+, Adreno 619) and one SIGSEGV: a
    Chromium check failing on one of WebView's own native threads, not the main thread; with the GPU crashes around
    it most likely the in-process GPU thread. It is not a renderer process that died (that would be the main thread).
  - "Input dispatching timed out" (ANR, 5 of 6 reports): the main thread waits in `DrawFrameTask::drawFrame` for the
    RenderThread, and the RenderThread waits inside `draw_gl`, once visibly on a lock inside the Adreno driver. The
    same GPU path, hung instead of crashed. The sixth ANR (a Klipad tablet) is the WebView binding to Google Play
    services on the main thread.
  - The rest (4 reports) are single crashes in system libraries (`libgui`, `libinput`, `libc`, `memset` on Android 7).
- **Devices**: tablets, mostly. Samsung Galaxy Tab A9+ (SM6375, Adreno 619) has 12 of the 32 reports; then Galaxy Tab
  S6 Lite, Redmi Pad Pro, Xiaomi Pad 6, OnePlus phones. Mali and Xclipse GPUs: one crash in four weeks. Devices with
  4 GB of memory crash more often (1.6% on 1.20.0) than those with 8 GB (0.25%).
- **Versions** (crash rate on Adreno GPUs, user-days): 1.17 and 1.18 (codes 17, 19) 0.25% and 0.39%; 1.18.x and
  1.19.0/1 (codes 20 to 22) 0 in 2,380 user-days; **1.19.2 (24) 1.9%**, **1.20.0 (25) 1.6%**, 1.21.0 (26) 1.2%,
  1.22.0 (27, one day) 4%. Over all GPUs, from 1.19.2 on about 18 crashes in 3,030 user-days, where the earlier rate
  predicts about 4: a fourfold rise.
- **What changed in 1.19.2**: the only visual change against 1.19.1 is `kerst: true` (Kerstsfeer, window from 13
  December); `kunst-polish` was still `'test'` there. The falling snow is CSS animation of `transform`, cheap per frame,
  but it makes the WebView produce and draw a frame every vsync for as long as the home screen, Settings or a menu
  is open (26 flakes on a wide screen, each with a fall and a sway animation). A home screen without it draws nothing
  while nobody touches it. More frames through the Adreno driver's WebView path means more chances to hit its bug.
  This is a correlation with a mechanism, not a proof: the app knows nothing about which screen was open (and must
  not).

## What we changed

- **Rustige sneeuw** (`'kerst-rustig'`, Android app only): after a minute without a touch, a key or a scroll the
  falling snow fades and leaves the page (`html.kerst-rest`, `display: none`) and the settled snow along the bottom
  stands still; the next touch brings both back (`restAfterIdle` in `web/js/kerst.js`, wired in
  `web/js/kerst-layer.js`, `REST_MS` 60 s). The snow comes back at once (no fade-in), its flakes already on their way.
  A new screen wakes it too (Android's back button fires no key). Nothing to rest with reduced motion. The website
  and the iOS app keep the snow as Mark approved it; the test builds (acceptance site, previews) rest like the
  Android app, so it can be seen there first. Smoke part `kerst_rest`. In the apps only from the first store version
  built with the flag `true`.

## Not the cause

- **WebGL**: only Lachspiegel uses it, and Lachspiegel is website only.
- **Canvas sizes**: the largest canvases are about a screen at the device's pixel ratio (some 2 MP on these tablets),
  far below the Adreno's texture limit; nothing points at them.
- **Start-up work on the main thread**: no ANR shows our code, a Capacitor plugin or storage on the main thread.
