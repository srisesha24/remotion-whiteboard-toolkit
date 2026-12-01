// The film's typeface: Outfit (SIL Open Font License), loaded through
// @remotion/google-fonts so it is guaranteed to be present when the video is
// rendered, whatever fonts the computer has installed.
//
// To change the typeface, swap "Outfit" for any other family in
// @remotion/google-fonts (for example "Sora" or "Manrope").

import { fontFamily, loadFont } from "@remotion/google-fonts/Outfit";

loadFont("normal", { weights: ["400", "500", "600", "700", "800"], subsets: ["latin"] });

export const FONT = fontFamily;
