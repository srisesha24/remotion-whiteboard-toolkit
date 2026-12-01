# Captions

Captions are written from the same script and the same measured voice timings
as the video, so they always match what is spoken. Change a line, rebuild, and
the captions are rewritten with it.

| Video | Command | Files written |
| --- | --- | --- |
| Starter | `npm run starter:captions` | `out/starter.srt`, `out/starter.vtt` |
| Film | `npm run film:captions` | `out/learning-that-lasts.srt`, `out/learning-that-lasts.vtt` |

You get two formats with the same content:

- **`.srt`**: upload this next to your video on most video platforms, learning
  platforms and editing tools.
- **`.vtt`**: the format web pages use.

## How a line becomes captions

```mermaid
flowchart TD
    A["A spoken line"] --> B{"Longer than<br/>84 characters?"}
    B -- No --> C["One caption"]
    B -- Yes --> D["Split at sentence ends,<br/>then at commas,<br/>into even pieces"]
    D --> E["Several captions"]
    C --> F["Wrap onto two balanced lines<br/>if longer than 42 characters"]
    E --> F
    F --> G["Time each caption:<br/>longer pieces stay up longer"]
    G --> H["Make sure no caption<br/>overlaps the next"]
    H --> I(["Write .srt and .vtt"])
```

1. **Split.** A line that is too long to read at once is cut into
   caption-sized pieces, at sentence ends first, then after commas.
2. **Wrap.** Each caption is laid out on at most two lines of similar length.
3. **Time.** A line's captions share the time that line is spoken, in
   proportion to their length.
4. **Tidy.** Each caption ends just before the next begins.

When a named character speaks, the caption starts with their name in capitals:

```
5
00:00:27,133 --> 00:00:29,183
LEARNER: I’ll just study it all tonight.
```

The name comes from that speaker's `label` in the `cast` list of
`script.json`. The narrator has no label, so narration is not prefixed.

## Adjusting the shape

Two numbers at the top of each captions script control the size:

| Name | Default | Meaning |
| --- | --- | --- |
| `MAX` | 84 | the most characters in one caption |
| `LINE` | 42 | the most characters on one line |

Use smaller numbers for short, quick captions (for example on a phone-shaped
video); larger numbers for fewer, fuller captions.

## Showing captions on a web page

```html
<video controls>
  <source src="learning-that-lasts.mp4" type="video/mp4" />
  <track default kind="captions" srclang="en" src="learning-that-lasts.vtt" />
</video>
```

## Separate captions or burned-in words?

The caption files are **separate** from the video: viewers can switch them on
or off, screen readers and search can read them, and they can be translated.
That is the accessible default.

The film also shows key words **in the picture** (headings, each character's
quote, the "why it works" cards). Those are part of the design, not a
replacement for captions. Always publish the caption file with the video.
