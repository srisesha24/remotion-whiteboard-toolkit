#!/bin/bash
# Double-click this file to rebuild the showcase film from its script (Mac).
# It records the voice, composes the music, writes the captions and renders
# the video to the "out" folder. Allow about five minutes.

cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo
  echo "  Node.js is not installed yet."
  echo "  Go to https://nodejs.org, install the version marked LTS, then try again."
  echo
  read -r -p "  Press Return to close. "
  exit 1
fi

if [ ! -d node_modules/remotion ]; then
  echo
  echo "  First run: installing the project's packages. This only happens once."
  echo
  npm install || { echo; echo "  The install did not finish. See docs/troubleshooting.md"; read -r -p "  Press Return to close. "; exit 1; }
fi

if npm run film; then
  echo
  echo "  Done. Your video is in the \"out\" folder: learning-that-lasts.mp4"
  echo
  open out
else
  echo
  echo "  Something stopped before the film was finished. The message above says what."
  echo "  More help: docs/troubleshooting.md"
  echo
fi
read -r -p "  Press Return to close. "
