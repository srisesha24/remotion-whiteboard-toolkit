#!/bin/bash
# Double-click this file to open the video preview (Mac).
# The first time, it installs what the project needs. That takes a few minutes.

cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo
  echo "  Node.js is not installed yet."
  echo
  echo "  1. Go to https://nodejs.org and install the version marked LTS."
  echo "  2. Then double-click this file again."
  echo
  read -r -p "  Press Return to close. "
  exit 1
fi

if [ ! -d node_modules/remotion ]; then
  echo
  echo "  First run: installing the project's packages."
  echo "  This takes a few minutes and only happens once."
  echo
  npm install || { echo; echo "  The install did not finish. See docs/troubleshooting.md"; read -r -p "  Press Return to close. "; exit 1; }
fi

echo
echo "  Opening the preview in your browser."
echo "  Keep this window open while you work. Close it to stop."
echo
npm start
