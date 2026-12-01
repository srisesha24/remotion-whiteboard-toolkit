# Explainer Video Toolkit

**Make narrated, animated explainer videos from a text file.**
Write the script, run one command, and get a finished video with voice-over,
music, captions and animation. Everything runs on your own computer: no
recording booth, no editing software, no subscriptions, no accounts.

[![A silent preview of the sample film](showcase/preview.gif)](https://srisesha24.github.io/remotion-whiteboard-toolkit/showcase/)

> **[Watch the full sample film with sound and captions](https://srisesha24.github.io/remotion-whiteboard-toolkit/showcase/)**
> (73 seconds), or [download it](showcase/learning-that-lasts.mp4?raw=true) (12 MB).
> The preview above is a short silent extract. Every part of the film (the
> narrator, the two characters' voices, the music, the captions and the
> animation) was produced by this toolkit from
> [one script file](src/film/script.json).

| | | |
| --- | --- | --- |
| ![Title](showcase/frame-1-title.jpg) | ![Chart](showcase/frame-2-curve.jpg) | ![Three habits](showcase/frame-3-habits.jpg) |
| ![Dialogue](showcase/frame-4-dialogue.jpg) | ![Cards](showcase/frame-5-mix.jpg) | ![Ending](showcase/frame-6-ending.jpg) |

---

## Who this is for

Instructional designers, trainers, teachers and anyone who needs a clear
explainer video and would rather **edit words than edit timelines**.
You do not need to know how to code to change the script, the voices or the
colours. If you do know a little code, you can build any scene you can imagine.

## What you get

| | What it does | Guide |
| --- | --- | --- |
| **Voice-over** | Turns your script into natural speech, with a different voice for each speaker. Runs offline. | [docs/voiceover.md](docs/voiceover.md) |
| **Captions** | Writes `.srt` and `.vtt` caption files that always match the voice. | [docs/captions.md](docs/captions.md) |
| **Music and sound** | Composes a gentle music bed that follows your film and dips under the voice. | [docs/sound.md](docs/sound.md) |
| **Animation** | Two ready-made styles: a simple *whiteboard* style and a *cinematic* style with characters. | [docs/animation.md](docs/animation.md) |
| **Two example videos** | A 3-line **starter** to learn on, and the 73-second **showcase film** above. | [docs/make-your-own.md](docs/make-your-own.md) |

---

## Quick start

You need one free program, **Node.js**. Everything else installs itself.

```mermaid
flowchart LR
    A["1. Install Node.js<br/>nodejs.org, the LTS button"] --> B["2. Download this project<br/>green Code button, Download ZIP"]
    B --> C["3. Double-click Start<br/>Start.bat on Windows<br/>Start.command on Mac"]
    C --> D(["The preview opens<br/>in your browser"])
```

### Step 1. Install Node.js

Go to **[nodejs.org](https://nodejs.org)**, click the button marked **LTS**, and
run the installer. Accept the default answers.

### Step 2. Download this project

On this page click the green **Code** button, then **Download ZIP**.
Unzip it somewhere easy to find, such as your Documents folder.

### Step 3. Start it

- **Windows:** open the folder and double-click **`Start.bat`**.
- **Mac:** open the folder and double-click **`Start.command`**.
  (The first time, right-click it and choose **Open**.)

The first start installs the project's packages. That takes a few minutes and
happens only once. Then your browser opens the preview. Pick **Film** in the
list on the left and press play.

<details>
<summary>Prefer typing commands? (click to open)</summary>

Open a terminal in the project folder and run these two commands:

```
npm install
```

```
npm start
```

</details>

Stuck? See **[docs/setup.md](docs/setup.md)** for the same steps with more
detail, and **[docs/troubleshooting.md](docs/troubleshooting.md)** for fixes.

---

## Make your first change (5 minutes)

The easiest place to begin is the **starter** video: three short lines.

1. Open [`src/starter/beats.json`](src/starter/beats.json) in any text editor
   (Notepad is fine).
2. Change the words inside the quotes after `"caption"`. Save.
3. Rebuild it. In a terminal in the project folder, run:

```
npm run starter
```

That records the new voice-over, rewrites the captions and renders
`out/starter.mp4`.

```mermaid
flowchart LR
    A["Edit the words<br/>beats.json"] --> B["npm run starter"]
    B --> C["New voice"]
    B --> D["New captions"]
    B --> E["New video<br/>out/starter.mp4"]
```

When that feels comfortable, do the same with the showcase film: edit
[`src/film/script.json`](src/film/script.json) and run `npm run film`
(or double-click **`Make-Film.bat`** / **`Make-Film.command`**).
The full walk-through is in **[docs/make-your-own.md](docs/make-your-own.md)**.

---

## How it works

One script file drives everything, so the voice, the captions, the music and
the pictures can never drift out of step with each other.

```mermaid
flowchart TD
    S["script.json<br/>your words, who says them"]
    S --> V["Voice<br/>npm run film:voice"]
    V --> A["One sound file per line"]
    V --> T["Timings<br/>how long each line lasts"]
    S --> TL["Timeline<br/>when everything happens"]
    T --> TL
    TL --> M["Music and sound cues<br/>npm run film:music"]
    TL --> C["Captions<br/>npm run film:captions"]
    TL --> P["Pictures<br/>scenes that follow the voice"]
    A --> R["Render<br/>npm run film:render"]
    M --> R
    P --> R
    R --> OUT(["out/learning-that-lasts.mp4"])
    C --> CAP(["out/learning-that-lasts.srt and .vtt"])
```

Change a line of the script and run `npm run film` again: the voice is
re-recorded, the scenes stretch or shrink to fit it, the music lands on the new
ending, and the captions are rewritten. More diagrams in
**[docs/how-it-works.md](docs/how-it-works.md)**.

---

## Commands

Run these in a terminal opened in the project folder.

| Command | What it does | How long |
| --- | --- | --- |
| `npm start` | Opens the live preview in your browser | a few seconds |
| `npm run starter` | Rebuilds the starter video (voice, captions, video) | about 1 minute |
| `npm run film` | Rebuilds the showcase film (voice, music, captions, video, sound check) | about 5 minutes |
| `npm run film:sound` | Re-records the voice, re-composes the music and rewrites the captions (no video) | about 1 minute |
| `npm run film:voice` | Only re-records the film's voice | about 1 minute |
| `npm run film:music` | Only re-composes the music | a few seconds |
| `npm run film:captions` | Only rewrites the caption files | instant |
| `npm run film:render` | Only renders the video | about 4 minutes |
| `npm run film:check` | Measures the sound of the rendered film | a few seconds |
| `npm run try-line -- "Some words."` | Lets you hear how a line will be spoken | a few seconds |
| `npm run icons` | Rebuilds the icon library after you add icon names | instant |
| `npm run doctor` | Checks that your setup is ready | instant |

The very first voice recording downloads the voice model (about 90 MB, once).
After that, everything works without an internet connection.

---

## What is in the folder

```mermaid
flowchart LR
    R["Project folder"] --> SRC["src<br/>the videos"]
    R --> SCR["scripts<br/>voice, music, captions"]
    R --> PUB["public/audio<br/>recorded sound"]
    R --> OUTF["out<br/>your finished videos"]
    R --> SHOW["showcase<br/>the sample film"]
    R --> DOCS["docs<br/>the guides"]
    SRC --> ST["starter<br/>3-line whiteboard video"]
    SRC --> FI["film<br/>the showcase film"]
    SRC --> LIB["lib<br/>drawing tools and icons"]
```

| Path | What it is |
| --- | --- |
| `Start.bat`, `Start.command` | Double-click to open the preview |
| `Make-Film.bat`, `Make-Film.command` | Double-click to rebuild the showcase film |
| `src/starter/beats.json` | **The starter's words. Edit this first.** |
| `src/film/script.json` | **The film's script. Edit this next.** |
| `src/film/look.ts` | The film's colours |
| `src/film/scenes.tsx`, `kit.tsx` | The film's scenes and its reusable parts |
| `src/lib/` | The whiteboard drawing tools and the icon library |
| `scripts/` | The tools behind each command |
| `out/` | Where your rendered videos and captions appear |
| `showcase/` | The finished sample film, its captions, still frames and the page that plays it online |

---

## Guides

1. **[Setup](docs/setup.md)**: install and start, step by step
2. **[Make your own video](docs/make-your-own.md)**: edit the script, voices and colours
3. **[How it works](docs/how-it-works.md)**: the whole pipeline in diagrams
4. **[Voice-over](docs/voiceover.md)**: voices, pacing, fixing pronunciation
5. **[Captions](docs/captions.md)**: how captions are split and timed
6. **[Music and sound](docs/sound.md)**: the music, the mix, using your own track
7. **[Animation](docs/animation.md)**: the whiteboard tools and the film kit
8. **[Troubleshooting](docs/troubleshooting.md)**: when something does not work

---

## Free to use: what each part is

This toolkit is released under the **MIT licence** (see [LICENSE](LICENSE)):
use it, change it and share it freely. It stands on these projects:

| Part | Made with | Licence |
| --- | --- | --- |
| Voice | [Kokoro](https://github.com/hexgrad/kokoro) text-to-speech, through [kokoro-js](https://www.npmjs.com/package/kokoro-js) | Apache-2.0 (open source) |
| Icons | [Tabler Icons](https://github.com/tabler/tabler-icons) | MIT (open source) |
| Typeface | [Outfit](https://fonts.google.com/specimen/Outfit) | SIL Open Font Licence |
| Sound conversion | [FFmpeg](https://ffmpeg.org) (included, nothing to install) | LGPL / GPL (open source) |
| Music and sound cues | Composed by code in this project | MIT, nothing to credit |
| Video engine | [Remotion](https://www.remotion.dev) | Free for individuals, non-profits and companies of up to 3 people; larger companies need a company licence. [Read their terms](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md). |

No part of it needs an account, a key or a paid plan to make the videos shown
here. The one thing to check is the Remotion licence if you work for a larger
organisation.

The sample film's facts (the forgetting curve, spaced practice, retrieval
practice and interleaving) are well-established findings from learning
research; the film is an illustration, and its chart is a sketch, not data.
