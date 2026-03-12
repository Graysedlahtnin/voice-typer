#!/bin/bash
# Voice Typer - Quick Setup Script
# Run this script to install dependencies and start the app

echo "🎤 Voice Typer Setup"
echo "===================="
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed."
    echo "   Please install it from https://nodejs.org (LTS version)"
    echo "   Then re-run this script."
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 18+ is required. You have $(node -v)."
    echo "   Please update from https://nodejs.org"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo ""

# Build TypeScript
echo "🔨 Building..."
npm run build
echo ""

echo "✅ Setup complete!"
echo ""
echo "To start Voice Typer, run:"
echo "  npm start"
echo ""
echo "Or to run it now:"
echo "  npx electron ."
echo ""
echo "First time? The settings window will open so you can paste your Groq API key."
echo "Get a free key at: https://console.groq.com"
