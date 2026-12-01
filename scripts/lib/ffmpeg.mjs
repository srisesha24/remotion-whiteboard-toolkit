// Finds FFmpeg (the tool that converts audio and video files).
//
// You do not need to install it: a copy ships inside Remotion, and this picks
// the right one for your computer. If that copy cannot be found, it falls back
// to an "ffmpeg" installed on the computer.

import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

export function findFfmpeg() {
  const arm = process.arch === "arm64";
  const candidates = {
    win32: ["compositor-win32-x64-msvc/ffmpeg.exe"],
    darwin: [arm ? "compositor-darwin-arm64/ffmpeg" : "compositor-darwin-x64/ffmpeg"],
    linux: arm ? ["compositor-linux-arm64-gnu/ffmpeg", "compositor-linux-arm64-musl/ffmpeg"] : ["compositor-linux-x64-gnu/ffmpeg", "compositor-linux-x64-musl/ffmpeg"],
  }[process.platform] ?? [];
  for (const c of candidates) {
    const file = path.join(ROOT, "node_modules", "@remotion", c);
    if (existsSync(file)) return file;
  }
  return "ffmpeg";
}
