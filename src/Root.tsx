import { Composition } from "remotion";
import { FILM_FPS, FILM_SCRIPT, Film, filmSchema, loadFilmTimings } from "./film/Film";
import { buildTimeline } from "./film/timeline";
import { IconLibrary, iconLibrarySchema, ICON_LIBRARY_FRAMES } from "./starter/IconLibrary";
import { Starter, starterSchema, STARTER_FRAMES } from "./starter/Starter";
import { FPS } from "./starter/beats";

// Every video in this project is listed here. Each <Composition> appears in
// the left-hand list of the preview, and its `id` is the name you render.

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* The showcase film: a short explainer with narration, two voices,
          music, sound cues and captions. Its length is worked out from the
          recorded voice, so it re-times itself when the script changes. */}
      <Composition
        id="Film"
        component={Film}
        durationInFrames={FILM_FPS * 90}
        fps={FILM_FPS}
        width={1920}
        height={1080}
        schema={filmSchema}
        defaultProps={{ durations: {}, marks: {}, music: "music.wav" }}
        calculateMetadata={async () => {
          const { durations, marks, music } = await loadFilmTimings();
          return {
            durationInFrames: buildTimeline(FILM_SCRIPT, durations, marks).total,
            props: { durations, marks, music },
          };
        }}
      />

      {/* The starter: three short lines in the whiteboard style. The easiest
          one to edit first. */}
      <Composition
        id="Starter"
        component={Starter}
        durationInFrames={STARTER_FRAMES}
        fps={FPS}
        width={1280}
        height={720}
        schema={starterSchema}
        defaultProps={{}}
      />

      {/* A catalogue of every icon in the library, each drawing itself. */}
      <Composition
        id="IconLibrary"
        component={IconLibrary}
        durationInFrames={ICON_LIBRARY_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
        schema={iconLibrarySchema}
        defaultProps={{}}
      />
    </>
  );
};
