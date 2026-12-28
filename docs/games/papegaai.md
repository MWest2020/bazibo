# Papegaai (Parrot)

Children love hearing themselves (Mark, 20 Nov 2026). In `web/games/papegaai/` a friendly parrot,
drawn in code, says back what the child says: hold the big button (or tap it, and tap again to
stop), talk for up to 10 seconds, and the parrot repeats it with its beak and three sound waves
moving with the sound. Then the same recording in other voices, all made on the device with the
Web Audio API from the child's own recording (no samples, no other voices, no speech synthesis):
Gewoon (as recorded), Muis (high and quick), Beer (low and slow), and in the full version
Achteruit (backwards), Echo, Koor (a choir of three parrots, low, middle and high) and Ballon (a
helium balloon: the pitch climbs). Calm: no timers, no scores, nothing to lose.

- `effects.js` (pure, tested): the voices' numbers, the 10 s cap (`createTake`), trimming the quiet
  ends, the gain that brings a take to a comfortable level (never more than 4× louder), the beak.
- `sound.js`: the microphone (through `capture-worklet.js`, or a ScriptProcessor where there is no
  AudioWorklet) and the voices, through a limiter and the shell's soft clipper; tested with a stand-in
  AudioContext.
- Privacy: the recording stays in memory only, is never saved or sent, and is dropped when the child
  leaves the game or the app goes to the background. The microphone is on only while recording; the
  first press on a device shows a one-line card and the parental gate first (the shell remembers only
  that yes, as `settings.micGate`). A refused or missing microphone shows a calm card. Android declares
  `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` (Capacitor's WebView client asks for both) and the
  microphone as not required; iOS has `NSMicrophoneUsageDescription`.
- Free: recording, Gewoon, Muis and Beer; the full version adds the other four voices. Nothing is saved.

## Skills

What the game practises, as the [executive function guideline](../reference/executive-function.md#the-rule) asks (audit of 28 Dec 2026).

- **Primary:** Language and voice play: saying something and hearing it back in funny voices.
- **Secondary:** Cause and effect: a button records, the parrot answers.
- **EF:** not trained (free play): play with your own voice, without a goal.

## Rules and internals (from AGENTS.md)

Moved here from AGENTS.md on 10 Dec 2026 (AGENTS.md keeps the hard rules short and points here). Nothing was dropped; dates and names are the decisions they record.

Papegaai (Parrot, id `papegaai`): the child holds the big button (or taps it, then taps again) and
talks for up to `MAX_SECONDS` (10); the parrot says it back and then in other voices. The voices,
the cap, trimming the quiet ends, the take's gain (`TARGET_PEAK`, never more than `MAX_BOOST`), the
level, the beak and the waves are pure in `web/games/papegaai/effects.js` (tested: every voice's
numbers, `playSeconds` (the balloon's glide uses the take up exactly), `worstGain` 1.5 or less so
layers and echoes never pile up, the cap at every sample rate). `sound.js` keeps its own audio
context and follows the sound setting; capture goes through `capture-worklet.js` (a ScriptProcessor
where there is no AudioWorklet); every voice reaches the speakers only through the limiter
(`LIMIT`) and the shell's soft clipper, an echo feeds back under 1 (tested with a fake
AudioContext). Never call `shell.tap()` or `sfx.unlock()` while recording: it puts iOS back in its
ambient session; while the microphone is (being) opened the voice and sound buttons do nothing at
all (no offer card over a live microphone). If starting to listen fails, `startCapture` closes the
stream itself. After the gate was passed once, a press asks the Permissions API first and sends a
'prompt' (Android's "only this time", a permission taken back) through the card and the gate again
(`askFirst`); a microphone that opened is not re-checked until the app has been in the background. A card that a press brings up waits until the finger lifts (`afterRelease`), and
the system question after the gate waits a task, so the browser's own click or the gate's Enter
never presses its button. Beer is a cuddly bear, not a monster (Mark's playtest, 20 Nov 2026:
slowed right down it scared): 0.8 times the pitch at 0.9 times the pace (`shift`, made apart by
`pitchShift`: a WSOLA `stretch`, then read faster; never louder than the take) and a low-pass at
2800 Hz; before it was the take at rate 0.62 (pitch and pace both) through 2400 Hz. Voices: Gewoon, Muis, Beer (free, `meta.freeVoices`), Achteruit, Echo,
Koor (three parrots: low, middle, high), Ballon (rising pitch) in the full version; new voices are
processing of the child's own recording only, with a name `papegaai.voice.<id>` and a sign in
`art.js`. Calm: no timers, no scores, nothing to lose. Saved: nothing (only the shell's
`settings.micGate`). Android: `RECORD_AUDIO` and `MODIFY_AUDIO_SETTINGS` (Capacitor's
`BridgeWebChromeClient` asks for both when the page asks for the microphone, and denies it unless
both are granted), the microphone feature not required; iOS: `NSMicrophoneUsageDescription` in
Dutch and English; `tests/native.test.js` checks both.
