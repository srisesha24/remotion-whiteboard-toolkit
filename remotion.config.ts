// Settings for previewing and rendering. All options: https://remotion.dev/docs/config

import { Config } from "@remotion/cli/config";

Config.setRspack(true); // the faster bundler
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true); // rendering again replaces the old file
