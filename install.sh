#!/bin/bash
set -e

echo ""
echo "🎤 Voice Typer Installer"
echo "========================"
echo ""

# Check for macOS
if [[ "$(uname)" != "Darwin" ]]; then
  echo "❌ Voice Typer only works on macOS. Sorry!"
  exit 1
fi

# Check for Node.js
if ! command -v node &> /dev/null; then
  echo "📦 Node.js is required but not installed."
  echo "   Download it from: https://nodejs.org"
  echo "   Install the LTS version, then run this script again."
  exit 1
fi

echo "✅ Node.js found: $(node --version)"

# Install location
INSTALL_DIR="$HOME/voice-typer"

if [ -d "$INSTALL_DIR" ]; then
  echo "🔄 Updating existing installation..."
  cd "$INSTALL_DIR"
  git pull origin main
else
  echo "📥 Downloading Voice Typer..."
  git clone https://github.com/Graysedlahtnin/voice-typer.git "$INSTALL_DIR"
  cd "$INSTALL_DIR"
fi

# Install dependencies
echo "📦 Installing dependencies..."
npm install --silent

# Build TypeScript
echo "🔨 Building..."
./node_modules/.bin/tsc

# Create the Electron app copy with proper naming
echo "🎨 Setting up app..."
if [ ! -d "$INSTALL_DIR/Voice Typer.app" ]; then
  cp -R "$INSTALL_DIR/node_modules/electron/dist/Electron.app" "$INSTALL_DIR/Voice Typer.app"

  # Rename binary so it shows as "Voice Typer" in Dock
  mv "$INSTALL_DIR/Voice Typer.app/Contents/MacOS/Electron" "$INSTALL_DIR/Voice Typer.app/Contents/MacOS/Voice Typer"

  # Update plist with proper name and icon
  /usr/libexec/PlistBuddy -c 'Set :CFBundleDisplayName Voice Typer' "$INSTALL_DIR/Voice Typer.app/Contents/Info.plist"
  /usr/libexec/PlistBuddy -c 'Set :CFBundleName Voice Typer' "$INSTALL_DIR/Voice Typer.app/Contents/Info.plist"
  /usr/libexec/PlistBuddy -c 'Set :CFBundleIdentifier com.kb.voice-typer' "$INSTALL_DIR/Voice Typer.app/Contents/Info.plist"
  /usr/libexec/PlistBuddy -c 'Set :CFBundleExecutable Voice Typer' "$INSTALL_DIR/Voice Typer.app/Contents/Info.plist"

  # Copy icon if iconutil is available
  if [ -d "$INSTALL_DIR/assets/AppIcon.iconset" ]; then
    iconutil -c icns "$INSTALL_DIR/assets/AppIcon.iconset" -o "$INSTALL_DIR/Voice Typer.app/Contents/Resources/AppIcon.icns" 2>/dev/null || true
    /usr/libexec/PlistBuddy -c 'Set :CFBundleIconFile AppIcon' "$INSTALL_DIR/Voice Typer.app/Contents/Info.plist" 2>/dev/null || true
  fi
fi

# Create wrapper .app in /Applications
echo "📱 Installing to Applications..."
rm -rf "/Applications/Voice Typer.app"
mkdir -p "/Applications/Voice Typer.app/Contents/MacOS"
mkdir -p "/Applications/Voice Typer.app/Contents/Resources"

cat > "/Applications/Voice Typer.app/Contents/MacOS/Voice Typer" << 'LAUNCHER'
#!/bin/bash
APP_DIR="$HOME/voice-typer"
ELECTRON="$APP_DIR/Voice Typer.app/Contents/MacOS/Voice Typer"
exec "$ELECTRON" "$APP_DIR" 2>/dev/null
LAUNCHER
chmod +x "/Applications/Voice Typer.app/Contents/MacOS/Voice Typer"

cat > "/Applications/Voice Typer.app/Contents/Info.plist" << 'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleExecutable</key>
    <string>Voice Typer</string>
    <key>CFBundleIdentifier</key>
    <string>com.kb.voice-typer</string>
    <key>CFBundleName</key>
    <string>Voice Typer</string>
    <key>CFBundleDisplayName</key>
    <string>Voice Typer</string>
    <key>CFBundleVersion</key>
    <string>1.0.0</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0.0</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleIconFile</key>
    <string>AppIcon</string>
    <key>LSMinimumSystemVersion</key>
    <string>11.0</string>
    <key>NSMicrophoneUsageDescription</key>
    <string>Voice Typer needs microphone access to transcribe your speech to text.</string>
    <key>NSHighResolutionCapable</key>
    <true/>
</dict>
</plist>
PLIST

# Copy icon to Applications wrapper
if [ -f "$INSTALL_DIR/Voice Typer.app/Contents/Resources/AppIcon.icns" ]; then
  cp "$INSTALL_DIR/Voice Typer.app/Contents/Resources/AppIcon.icns" "/Applications/Voice Typer.app/Contents/Resources/AppIcon.icns"
fi

# Sign the apps
codesign --force --deep --sign - "$INSTALL_DIR/Voice Typer.app" 2>/dev/null || true
codesign --force --deep --sign - "/Applications/Voice Typer.app" 2>/dev/null || true
xattr -cr "/Applications/Voice Typer.app" 2>/dev/null || true

# Add to Dock
echo "📌 Adding to Dock..."
defaults write com.apple.dock persistent-apps -array-add '<dict><key>tile-data</key><dict><key>file-data</key><dict><key>_CFURLString</key><string>/Applications/Voice Typer.app</string><key>_CFURLStringType</key><integer>0</integer></dict></dict></dict>'
killall Dock 2>/dev/null || true

# Add as login item
osascript -e 'tell application "System Events" to make login item at end with properties {path:"/Applications/Voice Typer.app", hidden:true}' 2>/dev/null || true

echo ""
echo "✅ Voice Typer installed!"
echo ""
echo "🚀 Launching now..."
open "/Applications/Voice Typer.app"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  HOW TO USE:"
echo "  • Press Option+Space to start/stop recording"
echo "  • Click the mic icon in your menu bar for Settings"
echo "  • You'll need a free Groq API key:"
echo "    https://console.groq.com/keys"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
