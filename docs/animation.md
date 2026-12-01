# Animation

The toolkit has two visual styles. Both are drawn with shapes and text, not
with imported video clips, so they stay sharp at any size and every render is
identical.

| Style | Looks like | Lives in | Good for |
| --- | --- | --- | --- |
| **Whiteboard** | Black lines drawing themselves on a paper background | `src/lib/`, `src/starter/` | Quick, simple explainers |
| **Cinematic** | A dusk landscape with light, characters, cards and charts | `src/film/` | Polished, story-led films |

```mermaid
flowchart TD
    subgraph WB["Whiteboard style"]
        DP["DrawnPath<br/>a line that draws itself"]
        DU["DrawnUnderline"]
        WP["WhiteboardPanel<br/>a hand-drawn box"]
        SI["SelfDrawIcon<br/>79 icons that sketch themselves"]
    end
    subgraph FK["Film kit"]
        SKY["Sky<br/>the world"]
        FL["Flare<br/>points of light"]
        RI["Rise, Label, StageHead<br/>headings"]
        TR["Tracker<br/>where are we"]
        LT["LowerThird, WhyCard<br/>words on screen"]
        FG["Figure<br/>people who pose and talk"]
        PL["Plant<br/>the running image"]
    end
    DP --> SI
    SI --> FK
    WB --> STARTER(["Starter video"])
    FK --> FILM(["Showcase film"])
```

---

## The whiteboard style

### The one idea behind it

Any line can be made to "draw itself" by revealing it from one end to the other:

```tsx
<path
  d={shape}
  pathLength={1}                    // treat the line as having length 1
  strokeDasharray="1 1"             // one dash, one gap
  strokeDashoffset={1 - progress}   // progress 0 = hidden, 1 = fully drawn
/>
```

`progress` is a number from 0 to 1. Tie it to time and the line draws on.
`DrawnPath` in `src/lib/draw.tsx` wraps exactly this:

```tsx
const frame = useCurrentFrame();
const progress = interpolate(frame, [0, 30], [0, 1], { extrapolateRight: "clamp" });

<svg viewBox="0 0 200 100">
  <DrawnPath d="M10 80 Q 100 10 190 80" progress={progress} strokeWidth={4} />
</svg>
```

### The whiteboard parts

| Part | What it is |
| --- | --- |
| `DrawnPath` | Any line or shape that draws itself |
| `DrawnUnderline` | A line that sweeps under a word |
| `WhiteboardPanel` | A box with slightly wobbly, hand-drawn edges, with your content inside |
| `SelfDrawIcon` | Any icon from the library, sketched stroke by stroke |

### Icons

The library has 79 line icons (from the open-source Tabler set). Play the
**IconLibrary** video in the preview to see them all with their names.

```tsx
<svg width={240} height={240}>
  <SelfDrawIcon name="rocket" cx={120} cy={120} r={90} progress={progress} />
</svg>
```

**Add more:** open `scripts/make-icons.mjs`, add an icon name from
[tabler.io/icons](https://tabler.io/icons) to the `CURATED_ICONS` list, and run
`npm run icons`.

### One thing at a time

When a drawing has several strokes, reveal them one after another. That is
what makes it read as a sketch instead of a fade. `SelfDrawIcon` does this for
you; in your own drawings, give each stroke its own slice of `progress`:

```tsx
const first = clamp01(progress / 0.5);          // draws during the first half
const second = clamp01((progress - 0.5) / 0.5); // draws during the second half
```

---

## The film kit

Everything in `src/film/kit.tsx` takes the current time `t` (in seconds) and
draws itself for that moment.

| Part | What it draws | Main settings |
| --- | --- | --- |
| `Sky` | The world: dusk sky, stars, drifting light, hills, trees, fireflies | `warmth`, `glowX`, `life`, `pools` |
| `Finish` | Film grain and soft foreground light, on top of everything | |
| `Flare` | A point of light with rays | `x`, `y`, `k` (brightness), `size`, `colour` |
| `Rise` | A headline that arrives word by word | `text`, `start`, `accent`, `size` |
| `Label` | Small spaced capitals above a heading | `colour` |
| `StageHead` | A chapter heading with a numbered badge | `n`, `words` |
| `Tracker` | The three steps, with the current one lit | `at` |
| `LowerThird` | A speaker's name and their line | `who`, `text`, `align` |
| `WhyCard` | A "why it works" card at the bottom | `text` |
| `Figure` | A person | `look`, `pose`, `talk`, `smile`, `dir` |
| `Plant` | A plant of light that grows and flowers | `grow`, `glow`, `bloom` |
| `glass` | The frosted-panel look, to spread into any box's style | |

### People

A `Figure` is drawn from simple shapes. It breathes and blinks by itself.

```tsx
<Figure x={500} dir={1} look={LEARNER} pose={POSES.talk} t={t} talk={1} smile={0.8} />
```

- **`look`** sets skin, hair, clothes: use `LEARNER` or `COACH`, or copy one
  and change the colours to make a new person.
- **`pose`** is one of `POSES.idle`, `talk`, `offer`, `think`, `cheer`, `shrug`.
- **`blendPose(a, b, k)`** moves smoothly from pose `a` to pose `b` as `k` goes
  from 0 to 1, which is how people move in the film.
- **`talk`** (0 to 1) moves the mouth and hands while a line is spoken.

### Moving things with time

Four small helpers from `src/film/look.ts` do most of the work:

| Helper | Meaning |
| --- | --- |
| `smooth(a, b, t)` | 0 before second `a`, 1 after second `b`, gently in between |
| `prog(t, start, dur)` | progress (0 to 1) of something that starts at `start` and lasts `dur` seconds |
| `pop(x)` | like 0 to 1, but overshoots a little: for things that pop in |
| `lerp(a, b, k)` | the value `k` of the way from `a` to `b` |

For example, a card that pops in when a line starts and fades when it ends:

```tsx
const line = b["s4-coa1"];
const show = pop(smooth(line.s, line.s + 0.4, t)) * (1 - smooth(line.e, line.e + 0.3, t));
<div style={{ ...glass, opacity: show, transform: `scale(${show})` }}>Hello</div>
```

### How a scene is put together

```mermaid
flowchart TD
    A["Scene 3: Space it out"] --> B["Sky<br/>background"]
    A --> C["Week board<br/>blocks appear on each line"]
    A --> D["Plant<br/>grows with each session"]
    A --> E["Two Figures<br/>pose and talk on their lines"]
    A --> F["StageHead and Tracker<br/>heading and progress"]
    G["Film.tsx adds on top"] --> H["LowerThird<br/>for each spoken line"]
    G --> I["WhyCard"]
    G --> J["Finish<br/>grain and light"]
```

Layers are drawn in order, the first at the back. The scene supplies the
world and the action; `Film.tsx` adds the words on screen, so every scene gets
them the same way.

### Changing the whole look

- **Colours:** `src/film/look.ts`. Change them there and every scene follows.
- **Typeface:** `src/film/font.ts`. Swap `Outfit` for another open font.
- **The world:** the `Sky` part in `kit.tsx`. Its hills, trees and lights are
  ordinary shapes you can restyle or replace.

### Why drawn, not filmed

- **Sharp at any size.** Render in HD or 4K from the same project.
- **Repeatable.** The same script always gives the same video.
- **Small.** A whole film is a few text files.
- **Fast to change.** Edit a word or a colour and render again.
