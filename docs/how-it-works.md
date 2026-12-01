# How it works

The whole toolkit rests on one idea:

> **The script is the single source of truth.**
> Voice, timing, music, captions and pictures are all worked out from it,
> so they cannot fall out of step.

## The pipeline

```mermaid
flowchart TD
    S["script.json<br/>the words and who says them"]

    subgraph SOUND["Sound"]
        V["film-voice<br/>records every line"]
        A["One sound file per line"]
        D["durations.json and marks.json<br/>measured timings"]
        M["film-music<br/>composes music and sound cues"]
    end

    subgraph TIME["Timing"]
        TL["timeline<br/>the frame every line starts and ends on"]
    end

    subgraph PICTURE["Picture"]
        SC["scenes<br/>drawn for each moment in time"]
    end

    S --> V
    V --> A
    V --> D
    S --> TL
    D --> TL
    TL --> M
    TL --> SC
    TL --> C["film-captions<br/>writes .srt and .vtt"]
    A --> R["Render"]
    M --> R
    SC --> R
    R --> MP4(["The finished video"])
    C --> CAP(["The caption files"])
```

## What one command does

`npm run film` runs five steps in order. Each one can also be run on its own.

```mermaid
sequenceDiagram
    participant You
    participant Voice as film:voice
    participant Music as film:music
    participant Captions as film:captions
    participant Render as film:render
    participant Check as film:check

    You->>Voice: npm run film
    Voice->>Voice: record each line, trim silence, set pauses
    Voice-->>Music: timings of every line
    Music->>Music: compose music that fits those timings
    Music-->>Captions: music and sound cue files
    Captions->>Captions: split lines into captions, time them
    Captions-->>Render: caption files
    Render->>Render: draw every frame, mix the sound
    Render-->>Check: the video file
    Check->>Check: measure loudness, look for silence
    Check-->>You: the video, captions and a sound report
```

## Why the pictures follow the voice

A recorded line is never exactly as long as you guessed. So nothing in the
film is placed at a fixed time. Instead:

1. The voice step **measures** each recorded line and writes the lengths to
   `public/audio/film/durations.json`. It also notes when each *sentence*
   inside a line begins (`marks.json`).
2. The **timeline** (`src/film/timeline.ts`) adds those lengths up, with the
   pauses from the script, into the exact frame each line starts and ends on.
3. Each **scene** asks the timeline "when is line `s3-coa1` spoken?" and moves
   its pictures at that moment.

```mermaid
flowchart LR
    A["Line is re-recorded<br/>now 0.4 s longer"] --> B["durations.json updates"]
    B --> C["Timeline shifts everything<br/>after it by 0.4 s"]
    C --> D["Pictures move"]
    C --> E["Captions move"]
    C --> F["Music ending moves"]
```

## The shape of the sample film

Each scene's length comes from its lines. This is the sample film as rendered.

```mermaid
flowchart LR
    A["Opening title<br/>3 s"] --> B["1 The forgetting curve<br/>12 s"]
    B --> C["2 Three small habits<br/>5 s"]
    C --> D["3 Space it out<br/>16 s"]
    D --> E["4 Pull it back<br/>15 s"]
    E --> F["5 Mix it up<br/>11 s"]
    F --> G["6 Recap and end title<br/>11 s"]
```

## How a frame is drawn

The video is 30 pictures a second. To draw any one of them, the toolkit works
out the time `t` in seconds and asks the scene what the picture looks like *at
that time*. Nothing is remembered from the frame before.

That is why:

- any frame can be rendered on its own, in any order, on several processor
  cores at once;
- a render today and a render next year give exactly the same video;
- the preview can jump anywhere instantly.

```mermaid
flowchart LR
    F["Frame 900"] --> T["t = 30.0 seconds"]
    T --> Q["Which scene? Scene 3,<br/>9.9 s after it began"]
    Q --> D["Draw the sky, the people,<br/>the week board, the plant<br/>as they are at 9.9 s"]
    D --> P["One finished picture"]
```

## The sound mix

Three kinds of sound are mixed while rendering: the voice lines, the music and
the soft sound cues. The music **ducks**: it drops when someone speaks and
rises a little in the gaps.

```mermaid
flowchart LR
    V["Voice lines<br/>level 0.85"] --> MIX["Mix"]
    MU["Music<br/>0.20 while someone speaks<br/>0.55 between lines"] --> MIX
    FX["Sound cues<br/>level 0.32"] --> MIX
    MIX --> OUT["The film's soundtrack"]
    OUT --> CHK["film:check<br/>no clipping, no dead air,<br/>voice above music"]
```

The levels are plain numbers at the top of `src/film/Film.tsx`. See
[sound.md](sound.md).

## Where each piece lives

| Piece | File |
| --- | --- |
| The words | `src/film/script.json` |
| Voice recorder | `scripts/film-voice.mjs` |
| Measured timings | `public/audio/film/durations.json`, `marks.json` |
| Timeline | `src/film/timeline.ts` |
| Music and sound cues | `scripts/film-music.mjs` |
| Captions | `scripts/film-captions.mjs` |
| Scenes | `src/film/scenes.tsx` |
| Reusable parts | `src/film/kit.tsx` |
| Colours | `src/film/look.ts` |
| Assembly and sound mix | `src/film/Film.tsx` |
| Sound check | `scripts/film-check.mjs` |

The **starter** video uses the same idea in miniature: `beats.json` holds the
words, `starter-voice.mjs` records them, `starter-captions.mjs` writes the
captions, and `Starter.tsx` draws the pictures.
