// Runs automatically before the preview and before a render. It makes sure the
// project is ready, and explains in plain words what to do if it is not.
//
//   1. Is Node.js new enough?
//   2. Has "npm install" been run?
//   3. Is the film's music there? If not, compose it now (a few seconds,
//      nothing is downloaded). If you have added your own music file, use that.
//
// You can also run it yourself at any time: npm run doctor

import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const say = (mark, text) => console.log(`  ${mark}  ${text}`);
let ready = true;

const [major, minor] = process.versions.node.split(".").map(Number);
if (major > 22 || (major === 22 && minor >= 18)) say("ok", `Node.js ${process.versions.node}`);
else {
  ready = false;
  say("!!", `Node.js ${process.versions.node} is too old. Install the current "LTS" version from https://nodejs.org, then try again.`);
}

if (existsSync(path.join(ROOT, "node_modules", "remotion"))) say("ok", "Project packages are installed");
else {
  ready = false;
  say("!!", "Project packages are missing. Run this once, then try again:  npm install");
}

if (ready) {
  const audio = path.join(ROOT, "public", "audio", "film");
  if (existsSync(path.join(audio, "music.wav")) && existsSync(path.join(audio, "sfx.wav"))) say("ok", "Film music is ready");
  else {
    say("..", "Composing the film's music (a few seconds, only needed once)");
    execFileSync(process.execPath, [path.join(ROOT, "scripts", "film-music.mjs")], { stdio: "ignore" });
    say("ok", "Film music is ready");
  }
  // Which music the film plays: your own file if you have added one, otherwise the composed music.
  const own = ["my-music.mp3", "my-music.wav", "my-music.m4a"].find((name) => existsSync(path.join(audio, name)));
  writeFileSync(path.join(audio, "soundtrack.json"), JSON.stringify({ music: own ?? "music.wav" }));
  if (own) say("ok", `Using your own music: public/audio/film/${own}`);
  if (existsSync(path.join(audio, "durations.json"))) say("ok", "Film voice is ready");
  else say("..", "The film has no recorded voice yet. Record it with:  npm run film:voice");
}

if (!ready) process.exit(1);
