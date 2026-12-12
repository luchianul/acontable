#!/usr/bin/env bash
# Builds the Android apk in GitHub Actions. Lives outside the workflow file so it
# can be changed with a normal push. Errors are printed as GitHub annotations.
set -uo pipefail

LOG=/tmp/ci-step.log
step() {
  local name="$1"; shift
  echo "== $name"
  if ! "$@" > "$LOG" 2>&1; then
    cat "$LOG"
    local msg
    msg=$(grep -E "What went wrong|error|Error|ERROR|FAILED|Exception|> " "$LOG" | grep -v "^\s*at " | head -20 | tr '\n' ' ' | cut -c1-1500)
    [ -z "$msg" ] && msg=$(tail -15 "$LOG" | tr '\n' ' ' | cut -c1-1500)
    echo "::error title=$name::$msg"
    exit 1
  fi
  tail -3 "$LOG"
}

# --- Android SDK: use the runner's one, or install command-line tools ---
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-/usr/local/lib/android/sdk}}"
SM=$(ls "$SDK"/cmdline-tools/*/bin/sdkmanager 2>/dev/null | sort | tail -1 || true)
if [ -z "$SM" ] || [ ! -w "$SDK" ]; then
  SDK="$HOME/android-sdk"
  install_tools() {
    mkdir -p "$SDK/cmdline-tools" &&
    curl -fsSL -o /tmp/clt.zip https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip &&
    unzip -q /tmp/clt.zip -d "$SDK/cmdline-tools" && mv "$SDK/cmdline-tools/cmdline-tools" "$SDK/cmdline-tools/latest"
  }
  step "Install Android command-line tools" install_tools
  SM="$SDK/cmdline-tools/latest/bin/sdkmanager"
fi
export ANDROID_HOME="$SDK" ANDROID_SDK_ROOT="$SDK"
echo "::notice title=Android SDK::$SDK"
(yes | "$SM" --licenses > /dev/null 2>&1) || true

# --- web app + Capacitor project ---
step "npm ci" npm ci
step "Tests" npm test
step "Copy offline files" npm run vendor
step "Create Android project" npx cap add android
step "Sync Android project" npx cap sync android

COMPILE=$(grep -oE "compileSdkVersion *= *[0-9.]+" android/variables.gradle | grep -oE "[0-9.]+$" || echo 37)
PKG=$("$SM" --list 2>/dev/null | grep -oE "platforms;android-${COMPILE}(\.[0-9]+)?" | head -1 || true)
echo "::notice title=Android platform::compileSdk $COMPILE, package ${PKG:-not listed (Gradle will download it)}"
if [ -n "$PKG" ]; then step "Install $PKG" "$SM" "$PKG" "platform-tools"; fi

pip install --quiet pillow > /dev/null 2>&1 || true
step "App icons" python3 scripts/icons.py --android

VERSION=$(node -p "require('./package.json').version")
sed -i "s/versionCode [0-9]*/versionCode ${GITHUB_RUN_NUMBER:-1}/; s/versionName \"[^\"]*\"/versionName \"$VERSION\"/" android/app/build.gradle
chmod +x android/gradlew
step "Gradle build" bash -c "cd android && ./gradlew assembleDebug --no-daemon --stacktrace"

mkdir -p dist
cp android/app/build/outputs/apk/debug/app-debug.apk "dist/Acontable-$VERSION.apk"
echo "::notice title=APK::dist/Acontable-$VERSION.apk"
