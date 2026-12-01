# Setup, step by step

This guide assumes you have never used a tool like this before.
It takes about ten minutes, most of it waiting for an install to finish.

```mermaid
flowchart TD
    A["Install Node.js"] --> B["Download and unzip the project"]
    B --> C{"Windows or Mac?"}
    C -- Windows --> D["Double-click Start.bat"]
    C -- Mac --> E["Right-click Start.command, choose Open"]
    D --> F["First run only:<br/>packages install, a few minutes"]
    E --> F
    F --> G["Your browser opens the preview"]
    G --> H["Choose Film on the left, press play"]
```

## What you need

- A Windows, Mac or Linux computer.
- An internet connection for the setup (not needed afterwards).
- About 1.5 GB of free disk space.

You do **not** need a microphone, video editing software, or any paid account.

## Step 1. Install Node.js

Node.js is the free program that runs the toolkit.

1. Go to **[nodejs.org](https://nodejs.org)**.
2. Click the big button marked **LTS**. A file downloads.
3. Open the downloaded file and click **Next** until it finishes.
   The default answers are fine.

Already have Node.js? You need version **22.18 or newer**. The toolkit tells you
if yours is too old.

## Step 2. Download the project

1. On the project's GitHub page, click the green **Code** button.
2. Click **Download ZIP**.
3. Find the ZIP in your Downloads folder and unzip it
   (Windows: right-click, **Extract All**. Mac: double-click).
4. Move the unzipped folder somewhere easy to find, such as **Documents**.

> If you use Git, you can clone the repository instead. Either way works.

## Step 3. Start the preview

### Windows

Open the project folder and double-click **`Start.bat`**.

If Windows shows a blue "Windows protected your PC" box, click **More info**,
then **Run anyway**. (Windows shows this for any downloaded script.)

### Mac

Open the project folder, **right-click `Start.command`** and choose **Open**,
then **Open** again. (Macs ask this once for any downloaded script. After the
first time you can simply double-click it.)

If the Mac says the file "cannot be executed", open the **Terminal** app, type
`chmod +x ` (with a space after it), drag `Start.command` into the Terminal
window, press Return, and try again.

### Linux, or if you prefer typing

Open a terminal in the project folder and run:

```
npm install
```

```
npm start
```

## What happens on the first start

A black window opens and lines of text scroll past. That is normal.

1. **Packages install.** A few minutes, once.
2. **The setup check runs.** You should see lines beginning with `ok`.
3. **Your browser opens the preview** (the address starts with `localhost`,
   which means "this computer"; nothing is on the internet).

Leave the black window open while you work. Closing it stops the preview.

## Step 4. Look around the preview

- The list on the left has three videos:
  **Film** (the showcase), **Starter** (three lines, whiteboard style) and
  **IconLibrary** (every icon you can use).
- Click one, then press the **space bar** to play.
- Drag the playhead at the bottom to move through the video.

## Step 5. Make a video file

Rendering turns the preview into a real `.mp4` file.

- **Starter:** in a terminal in the project folder, run `npm run starter`.
- **Showcase film:** double-click **`Make-Film.bat`** (Windows) or
  **`Make-Film.command`** (Mac), or run `npm run film`.

Finished videos appear in the **`out`** folder.

The first time you record a voice, the voice model downloads (about 90 MB).
That happens once; later runs need no internet.

## How to open a terminal in the project folder

Several commands in these guides are typed into a terminal.

- **Windows:** open the project folder in File Explorer, click the address bar
  at the top, type `cmd` and press Enter.
- **Mac:** open the **Terminal** app, type `cd ` (with a space), drag the
  project folder into the window, and press Return.

Then type the command exactly as shown and press Enter.

## Next

Go to **[Make your own video](make-your-own.md)**.
If something went wrong, see **[Troubleshooting](troubleshooting.md)**.
