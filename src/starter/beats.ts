// The starter's words live in beats.json, so the video (Starter.tsx) and the
// scripts that record the voice and write the captions all read the same file.
// Edit beats.json, not this file.
//
// Each beat lasts `beatFrames` frames. Its narration is
// public/audio/starter/{id}.mp3 and plays inside that window; its caption is
// shown across the same window, so voice and captions always line up.

import data from "./beats.json";

export type IconName = "idea" | "sketch" | "build";
export type Beat = { id: string; caption: string; icon: IconName };

export const FPS: number = data.fps;
export const BEAT_FRAMES: number = data.beatFrames;
export const BEATS: Beat[] = data.beats as Beat[];
export const STARTER_FRAMES: number = BEATS.length * BEAT_FRAMES;
