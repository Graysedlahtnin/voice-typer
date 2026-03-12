# Voice Typer

A system-wide voice-to-text app for macOS. Press **Option+Space** anywhere to dictate, and your speech is transcribed and pasted at your cursor.

Powered by [Groq](https://groq.com)'s Whisper API for fast, accurate transcription with automatic filler word removal.

## Install

Open Terminal (search for "Terminal" in Spotlight) and paste this command:

```bash
curl -sL https://raw.githubusercontent.com/Graysedlahtnin/voice-typer/main/install.sh | bash
```

That's it! The installer handles everything automatically.

### Requirements

- **macOS 11+** (Apple Silicon or Intel)
- **Node.js 18+** — download from [nodejs.org](https://nodejs.org) if you don't have it
- **Free Groq API key** — get one at [console.groq.com/keys](https://console.groq.com/keys)

## Setup

After installing, click the microphone icon in your menu bar and go to **Settings**:

1. Paste your **Groq API key** (get one free at [console.groq.com/keys](https://console.groq.com/keys))
2. Grant **Microphone** permission when macOS asks
3. Grant **Accessibility** permission in System Settings → Privacy & Security → Accessibility

## How to Use

1. Press **Option+Space** to start recording
2. Speak naturally — filler words like "um" and "uh" are automatically removed
3. Press **Option+Space** again to stop
4. Your transcribed text is pasted wherever your cursor is

## Troubleshooting

**"No speech detected"** — Make sure your mic is working and you're speaking clearly.

**Text doesn't paste** — Grant Accessibility permission in System Settings → Privacy & Security → Accessibility. Add "Voice Typer" to the list.

**Hotkey doesn't work** — The hotkey might conflict with another app. Try changing it in Settings.

## Built With

- [Electron](https://electronjs.org) — desktop app framework
- [Groq Whisper](https://groq.com) — fast speech-to-text API
- [Llama 3.3](https://groq.com) — text cleanup via Groq's LLM API
