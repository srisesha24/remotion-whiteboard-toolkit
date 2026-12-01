# Make your own video

Start small and work up. Each level below needs a little more than the last.

```mermaid
flowchart LR
    L1["Level 1<br/>Change the words<br/>of the starter"] --> L2["Level 2<br/>Rewrite the<br/>film's script"]
    L2 --> L3["Level 3<br/>Change voices,<br/>pace and colours"]
    L3 --> L4["Level 4<br/>Build your<br/>own scenes"]
```

| Level | You edit | You need to know |
| --- | --- | --- |
| 1 | `src/starter/beats.json` | How to edit text and save a file |
| 2 | `src/film/script.json` | The same |
| 3 | `script.json`, `src/film/look.ts` | The same, plus copying a colour code |
| 4 | `src/film/scenes.tsx` | Some JavaScript or React |

**Use a plain text editor**, not a word processor. Notepad (Windows) and
TextEdit in plain-text mode (Mac) both work.
[Visual Studio Code](https://code.visualstudio.com) is free and friendlier: it
colours the text and warns you about a missing quote or comma.

---

## Level 1: change the starter's words

Open **`src/starter/beats.json`**:

```json
{
  "fps": 30,
  "beatFrames": 80,
  "beats": [
    { "id": "beat-0", "caption": "Got an idea?", "icon": "idea" },
    { "id": "beat-1", "caption": "Sketch it out.", "icon": "sketch" },
    { "id": "beat-2", "caption": "Bring it to life.", "icon": "build" }
  ]
}
```

- **`caption`** is what is spoken *and* what appears on screen. Change the words
  between the quotes.
- **`beatFrames`** is how long each line stays up. The video runs at 30 frames
  a second, so `80` is about 2.7 seconds. Longer sentence? Use a bigger number
  (`120` is 4 seconds).
- **`icon`** is one of `idea`, `sketch` or `build`.

Save, then run:

```
npm run starter
```

Your video is `out/starter.mp4`, with captions beside it.

### The two rules of editing these files

1. Keep every **quote mark** `"` and **comma** `,` exactly where it was.
   Only change the words between the quotes.
2. If a command suddenly fails after an edit, a quote or comma is almost always
   the reason. Undo your last change and try again.

---

## Level 2: rewrite the film's script

Open **`src/film/script.json`**. It has two parts: the **cast** and the **scenes**.

```mermaid
flowchart TD
    S["script.json"] --> CAST["cast<br/>who can speak, and with which voice"]
    S --> SCN["scenes<br/>the chapters of the film"]
    SCN --> B["beats<br/>the lines, in order"]
    B --> ID["id<br/>the line's name"]
    B --> SP["speaker<br/>someone from the cast"]
    B --> TX["text<br/>what they say"]
```

One line of the script looks like this:

```json
{
  "id": "s3-lrn1",
  "speaker": "learner",
  "text": "I'll just study it all tonight."
}
```

- **`text`**: change this freely. It is what is spoken, and what the captions show.
- **`speaker`**: who says it. Must be a name from the `cast` list at the top.
- **`id`**: the line's name. **Leave ids as they are**; the pictures use them
  to know when to move.

Then rebuild the film (about five minutes):

```
npm run film
```

or double-click **`Make-Film.bat`** / **`Make-Film.command`**.

### What follows your words automatically

| You change | What updates by itself |
| --- | --- |
| The words of a line | The voice, the captions, the length of the scene, the music's ending |
| A character's line | The quote shown at the bottom of the screen |
| How long a line is | Every picture that waits for that line |

### What does not follow automatically

Some words are **drawn into the pictures**: the big headings, the labels on the
chart, the text on the cards. Those live in `src/film/scenes.tsx` and
`src/film/Film.tsx` as ordinary text between quotes. Search for the words you
see on screen, change them, and save. The preview updates as you type.

| On-screen words | Where they are |
| --- | --- |
| Title, headings, chart labels, card text | `src/film/scenes.tsx` |
| The three habit names and their colours | `src/film/look.ts` (`STEP_NAMES`, `STEP_COLOURS`) |
| "Why it works" cards, the closing footer | `src/film/Film.tsx` (`WHY`, `FOOTER`) |

---

## Level 3: voices, pace and colours

### Change a voice

At the top of `script.json`:

```json
"cast": {
  "narrator": { "voice": "af_heart", "speed": 0.92 },
  "coach": { "voice": "af_bella", "speed": 0.95, "label": "Coach" },
  "learner": { "voice": "am_michael", "speed": 0.95, "label": "Learner" }
}
```

- **`voice`**: pick any voice from the list in [voiceover.md](voiceover.md).
- **`speed`**: `1` is normal. `0.9` is a little slower and calmer.
- **`label`**: the name shown with that person's lines. A speaker with no label
  (the narrator) is heard but not named on screen.

Hear a voice before committing to it:

```
npm run try-line -- "This is how I sound." bm_george
```

Then open `out/try-line.wav`.

### Change the pace

In `script.json`, `defaults` sets the pauses, in seconds:

```json
"defaults": { "lead": 0.5, "gap": 0.55, "tail": 0.6 }
```

- **`lead`**: quiet before the first line of each scene
- **`gap`**: pause between lines
- **`tail`**: quiet after the last line of each scene

Any scene can override these with its own `"lead"` or `"tail"`, and any line
with its own `"gap"`.

### Change the colours

Open **`src/film/look.ts`**. Each colour is a six-character code:

```ts
export const C = {
  night: "#0F0B26",
  amber: "#FFC566",
  mint: "#6FE7C4",
  ...
```

Replace a code with your own (search the web for "colour picker" to find
codes). Keep text colours light and backgrounds dark so words stay readable;
the comment at the top of the file explains the contrast to aim for.

### Fix a mispronounced word

Add a `tts` field with a spelling that sounds right. The screen and captions
keep showing `text`; only the voice uses `tts`.

```json
{ "id": "s1-vo1", "speaker": "narrator", "text": "Welcome to ACME.", "tts": "Welcome to Ack-mee." }
```

More in [voiceover.md](voiceover.md).

---

## Level 4: build your own scenes

Each scene is a small function that draws a picture for a moment in time.
It is given `t` (seconds since the scene began) and `b` (when each line is
spoken), and returns what to draw.

```tsx
export const MyScene: React.FC<{ t: number; b: Beats }> = ({ t, b }) => {
  const line = b["s7-vo1"];                       // when this line is spoken
  const show = smooth(line.s, line.s + 0.4, t);   // fade in as it starts
  return (
    <AbsoluteFill>
      <Sky t={t} />
      <Rise text="A new idea" t={t} start={line.s} />
      <Flare x={960} y={540} k={show} />
    </AbsoluteFill>
  );
};
```

To add it to the film:

1. Add a scene with id `s7` (and its lines) to `script.json`.
2. Write the scene in `src/film/scenes.tsx`.
3. Add `case "s7": return <MyScene t={t} b={b} />;` to the `picture` function
   in `src/film/Film.tsx`.

The reusable parts (sky, light, headings, people, cards) are described in
[animation.md](animation.md).

---

## A good working rhythm

```mermaid
flowchart LR
    A["Edit the script"] --> B["npm run film:sound"]
    B --> C["Watch in the preview<br/>npm start"]
    C --> D{"Happy?"}
    D -- "Not yet" --> A
    D -- Yes --> E["npm run film"]
    E --> F(["Finished video in out"])
```

The preview shows changes within a second or two, so adjust there, and only
render the full video when you are happy.
