# Troubleshooting

Start here:

```
npm run doctor
```

It checks your setup and says in plain words what is missing.

```mermaid
flowchart TD
    A["Something is not working"] --> B{"Does the preview open?"}
    B -- No --> C{"What does the window say?"}
    C -- "node is not recognized" --> D["Install Node.js from nodejs.org,<br/>then close and reopen the window"]
    C -- "Node.js is too old" --> E["Install the current LTS<br/>from nodejs.org"]
    C -- "packages are missing" --> F["Run: npm install"]
    C -- "Something else" --> G["See the table below"]
    B -- Yes --> H{"What is wrong?"}
    H -- "A command failed after I edited a file" --> I["A quote or comma is missing.<br/>Undo the last edit"]
    H -- "No sound in the film" --> J["Run: npm run film:voice<br/>then: npm run film:music"]
    H -- "A word is said wrongly" --> K["Add a tts spelling.<br/>See voiceover.md"]
    H -- "Voice and pictures are out of step" --> L["Run: npm run film"]
```

## Common problems

| What you see | Why | What to do |
| --- | --- | --- |
| `'node' is not recognized` or `command not found: node` | Node.js is not installed, or the window was open before you installed it | Install Node.js from [nodejs.org](https://nodejs.org), then close the window and open a new one |
| `Node.js ... is too old` | The toolkit needs Node.js 22.18 or newer | Install the current **LTS** from [nodejs.org](https://nodejs.org) |
| `Project packages are missing` | `npm install` has not run, or did not finish | Run `npm install` in the project folder |
| `npm install` stops with a network error | The connection dropped, or a company network is blocking downloads | Try again. On a work computer, ask IT whether `registry.npmjs.org` is allowed |
| Windows: "Windows protected your PC" | Windows warns about any downloaded script | Click **More info**, then **Run anyway** |
| Mac: "cannot be opened because it is from an unidentified developer" | Macs warn about any downloaded script | Right-click the file, choose **Open**, then **Open** |
| Mac: the `.command` file "could not be executed" | The file lost its permission to run when it was unzipped | In Terminal: type `chmod +x `, drag the file in, press Return |
| The first voice recording seems stuck | It is downloading the voice model (about 90 MB), once | Wait a few minutes. Later runs are quick |
| Voice recording fails with a download error | The model download was blocked or interrupted | Check the connection and run it again. On a work network, ask IT whether `huggingface.co` is allowed |
| `Unexpected token` or `JSON` error after editing a script | A quote `"` or comma `,` is missing or extra | Undo your last edit. Each line needs both quotes; items in a list are separated by commas, with none after the last |
| `Line "..." is spoken by "...", who is not in the "cast" list` | A line's `speaker` is not one of the names in `cast` | Fix the spelling of the speaker, or add them to `cast` |
| The film plays with no sound in the preview | Browsers block sound until you click the page | Click anywhere in the preview, then press play |
| The film has no voice at all | The voice files are missing | Run `npm run film:voice` |
| Voice, captions or pictures are out of step | Some steps were run and others were not | Run `npm run film` to rebuild everything in order |
| A heading or label still shows old words | Some words are drawn into the pictures | Change them in `src/film/scenes.tsx` (see [make-your-own.md](make-your-own.md)) |
| Rendering is slow | Rendering draws every frame; a 73-second film is about 2,200 pictures | Normal. Allow a few minutes; close other heavy programs |
| The render stops with a browser error | The first render downloads a small browser used for drawing | Check the connection and run it again |
| `EPERM` or "file is in use" when rendering | The video is open in a player | Close the video, then render again |
| `npm start` says the port is in use | A preview is already running | Use the preview that is already open, or close its window first |

## Starting completely fresh

If the project is in a muddle, this resets everything that was installed or
generated. Your scripts and your edits are kept.

1. Close any open preview windows.
2. Delete the folders **`node_modules`** and **`out`** inside the project.
3. Run `npm install`, then `npm start`.

## Checking the sound

```
npm run film:check
```

measures the rendered film for clipping, silent gaps and voice-to-music
balance. See [sound.md](sound.md).

## Still stuck?

Open an issue on the project's GitHub page and include:

- your operating system (Windows, Mac, Linux);
- the output of `npm run doctor`;
- the command you ran and the message you got.
