# Voice-over

The voices are made on your own computer by **Kokoro**, an open
text-to-speech model (Apache-2.0 licence). There is no account, no key and no
cost per word. After the model has been downloaded once (about 90 MB), voice
recording works with the internet switched off.

| Video | Command | Script | Sound files |
| --- | --- | --- | --- |
| Starter | `npm run starter:voice` | `src/starter/beats.json` | `public/audio/starter/` |
| Film | `npm run film:voice` | `src/film/script.json` | `public/audio/film/` |

## What happens to each line

```mermaid
flowchart LR
    A["A line of the script"] --> B["Split into sentences"]
    B --> C["Speak each sentence<br/>in the speaker's voice"]
    C --> D["Trim the silence<br/>off both ends"]
    D --> E["Widen very short<br/>comma pauses"]
    E --> F["Join the sentences<br/>with a set pause"]
    F --> G["Save the sound file"]
    F --> H["Write its length<br/>and sentence times"]
```

Recording sentence by sentence, then joining them with a fixed pause, is what
gives the narration a calm, even pace instead of rushing from one sentence
into the next.

## Choosing voices

Voices are named by accent and gender: the first letter is **a** for American
or **b** for British, the second is **f** for a female or **m** for a male
voice.

| American, female | American, male | British, female | British, male |
| --- | --- | --- | --- |
| `af_heart` | `am_michael` | `bf_emma` | `bm_george` |
| `af_bella` | `am_fenrir` | `bf_isabella` | `bm_fable` |
| `af_nicole` | `am_puck` | `bf_alice` | `bm_lewis` |
| `af_aoede` | `am_adam` | `bf_lily` | `bm_daniel` |
| `af_kore` | `am_echo` | | |
| `af_sarah` | `am_eric` | | |
| `af_nova` | `am_liam` | | |
| `af_sky` | `am_onyx` | | |
| `af_alloy` | | | |
| `af_jessica` | | | |
| `af_river` | | | |

The sample film uses `af_heart` for the narrator, `af_bella` for the coach and
`am_michael` for the learner.

**Hear a voice before you use it:**

```
npm run try-line -- "Hello. This is how I sound." bf_emma
```

Then open `out/try-line.wav`. You can add a speed after the voice name
(for example `0.9`).

Set each speaker's voice in the `cast` list at the top of `script.json`:

```json
"narrator": { "voice": "af_heart", "speed": 0.92 }
```

For the starter, set the voice for one run like this:

- Windows: `set KOKORO_VOICE=bm_george` then `npm run starter:voice`
- Mac or Linux: `KOKORO_VOICE=bm_george npm run starter:voice`

## Pace

Three numbers near the top of `scripts/film-voice.mjs` set the pauses inside a
line, in seconds:

| Name | Default | Pause after |
| --- | --- | --- |
| `STOP` | 0.6 | a full stop, question mark or exclamation mark |
| `COLON` | 0.4 | a colon or semicolon |
| `COMMA` | 0.26 | the shortest a comma pause is allowed to be |

The pause **between** lines is `gap` in `script.json`, and each speaker's
overall speed is `speed` in the `cast` list.

## Fixing pronunciation

Speech models sometimes misread names, abbreviations and unusual words.

1. **Test it:** `npm run try-line -- "Your sentence here."` and listen.
2. **Respell it** until it sounds right, for example `Ack-mee` for *ACME*, or
   `S Q L` for *SQL*.
3. **Put the working spelling in a `tts` field.** The screen and the captions
   still show `text`:

```json
{ "id": "s1-vo1", "speaker": "narrator", "text": "Welcome to ACME.", "tts": "Welcome to Ack-mee." }
```

Things that help:

- Write numbers the way they should be said: `twenty` rather than `20`.
- Very short fragments can be spoken oddly. If a two- or three-word piece
  after a colon sounds wrong, turn it into a full sentence.
- A comma adds a small pause. Remove one to tighten a phrase; add one to slow
  it down.

## Re-recording only some lines

Recording the whole film takes about a minute. To redo just the lines you
changed, name them:

```
node scripts/film-voice.mjs s3-lrn1 s4-coa1
```

Then run `npm run film:music` and `npm run film:captions` so the music and
captions pick up the new timings (or simply run `npm run film`).

## Using a different voice engine, or a human voice

Nothing else in the toolkit cares how the sound files were made. To use your
own recordings, save one file per line as
`public/audio/film/<line id>.wav`, and put each one's length in seconds in
`durations.json`. Everything after that works as before.
