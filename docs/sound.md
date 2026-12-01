# Music and sound

The film has three layers of sound: the **voice**, a **music bed**, and a few
soft **sound cues** that land on moments in the picture.

```mermaid
flowchart TD
    TL["Timeline<br/>when scenes and lines happen"] --> MU["film-music"]
    MU --> M["music.wav<br/>follows the scenes,<br/>ends on the end title"]
    MU --> S["sfx.wav<br/>soft cues on picture moments"]
    V["Voice lines"] --> MIX["Mix while rendering"]
    M --> DUCK["Ducking<br/>music drops under the voice"]
    DUCK --> MIX
    S --> MIX
    MIX --> OUT(["Soundtrack of the video"])
```

## The music is composed by code

`npm run film:music` writes the music from scratch each time: every note is
built from simple tones inside `scripts/film-music.mjs`. Nothing is downloaded,
so there is nothing to license and nobody to credit.

Because it reads the film's timeline, the music **fits your film**:

- a bar line falls exactly where scene 1 begins;
- it gets fuller scene by scene, and is fullest at the recap;
- its final chord lands with the end title, however long your script is.

The piece is in F major at 100 beats a minute: soft piano, a warm pad, a
gentle bass, a quiet pulse and a marimba. There are no drums.

It takes a few seconds to compose, so the music files are not stored in the
project. The setup check composes them automatically the first time you start.

## The mix

Open `src/film/Film.tsx`. Near the top:

```ts
const VOICE = 0.85;
const MUSIC_UNDER_VOICE = 0.2;
const MUSIC_BETWEEN = 0.55;
const SFX = 0.32;
```

Each number is a volume from `0` (silent) to `1` (full).

| To do this | Change |
| --- | --- |
| Make the music quieter under speech | lower `MUSIC_UNDER_VOICE` |
| Make the music swell more between lines | raise `MUSIC_BETWEEN` |
| Remove the sound cues | set `SFX` to `0` |
| Remove the music | set both music numbers to `0` |

The music moves between its two levels smoothly, so it never pumps.

## Checking the sound without listening to all of it

```
npm run film:check
```

measures the rendered film and reports:

```
  ok   length matches the timeline
  ok   no clipping: loudest moment is -4.5 dBFS
  ok   no dead air anywhere in the film
  ok   voice is even
  ok   music between lines sits well under the voice
```

A line marked `CHECK` instead of `ok` tells you what to look at.
The check is a safety net, not a substitute for your ears: always listen to
the finished video before you share it.

## Shaping the music

At the top of `scripts/film-music.mjs`:

| Name | Default | Meaning |
| --- | --- | --- |
| `MUSIC_PEAK` | 0.5 | how loud the music file is overall |
| `CUE_LEVEL` | 0.4 | how loud the sound cues are (`0` for none) |

Further down, the `section` function sets how busy each instrument is in each
scene, from `0` (silent) to `1` (full). For a calmer score, lower `pulse` and
`mallet`; for a livelier one, raise them.

The sound cues are listed in `soundCues` in `src/film/timeline.ts`: each is a
moment (for example "the first habit is named") and a kind of sound.

## Using your own music

1. Save your track in **`public/audio/film/`** with the name **`my-music.mp3`**
   (or `my-music.wav` or `my-music.m4a`). It should be at least as long as the
   film.
2. Rebuild as usual: `npm run film`. (If the preview is open, close it and
   start it again so it notices the new file.)

When a file with that name is there, the film plays it in place of the
composed music, with the same ducking under the voice. Delete or rename the
file to go back to the composed music. The sound cues are kept either way; set
`SFX` to `0` in `src/film/Film.tsx` if they do not suit your track.

Only use music you have the right to use, and keep a note of its licence and
any credit it requires.
