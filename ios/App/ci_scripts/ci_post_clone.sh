#!/bin/sh
# Xcode Cloud runs this right after it downloads the code.
# It installs Node and the app's packages, then copies the editor (app/) into the iPhone project,
# so the Capacitor plugins are in place before Xcode builds.
set -e
cd "$CI_PRIMARY_REPOSITORY_PATH"
export HOMEBREW_NO_INSTALL_CLEANUP=1
export HOMEBREW_NO_ENV_HINTS=1
# The desktop app's Electron download isn't needed for the iPhone build.
export ELECTRON_SKIP_BINARY_DOWNLOAD=1

echo "== Installing Node.js"
# node@24 is the current long-term-support version; fall back to the newest Node if Homebrew ever retires it
if ! brew install node@24; then
  brew install node
fi
for dir in /opt/homebrew/opt/node@24/bin /usr/local/opt/node@24/bin; do
  if [ -d "$dir" ]; then export PATH="$dir:$PATH"; fi
done
echo "node $(node --version), npm $(npm --version)"

echo "== Installing packages"
npm ci --no-audit --no-fund

echo "== Copying the editor into the iPhone project"
npx cap sync ios
echo "== Done"
