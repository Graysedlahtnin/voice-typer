import {
  app,
  BrowserWindow,
  globalShortcut,
  ipcMain,
  Tray,
  Menu,
  nativeImage,
  systemPreferences,
  screen,
} from "electron";
import * as path from "path";
import { transcribeAudio, cleanupText } from "./groq";
import { getSettings, setSettings, Settings } from "./settings";
import { pasteAtCursor } from "./paste";

let mainWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isRecording = false;

function createMainWindow() {
  const display = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = display.workAreaSize;

  mainWindow = new BrowserWindow({
    width: 300,
    height: 80,
    x: Math.round(screenWidth / 2 - 150),
    y: screenHeight - 120,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    hasShadow: true,
    roundedCorners: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  mainWindow.loadFile(path.join(__dirname, "..", "src", "renderer", "index.html"));
  mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  // Keep the window visible but in idle state
  mainWindow.showInactive();
}

function createSettingsWindow() {
  if (settingsWindow) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 480,
    height: 520,
    resizable: false,
    minimizable: false,
    maximizable: false,
    title: "Voice Typer Settings",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });

  settingsWindow.loadFile(
    path.join(__dirname, "..", "src", "renderer", "settings.html")
  );

  settingsWindow.on("closed", () => {
    settingsWindow = null;
  });
}

function createTray() {
  const size = 22;
  const buf = Buffer.alloc(size * size * 4, 0);
  function setPixel(x: number, y: number) {
    if (x >= 0 && x < size && y >= 0 && y < size) {
      const i = (y * size + x) * 4;
      buf[i] = 0; buf[i+1] = 0; buf[i+2] = 0; buf[i+3] = 255;
    }
  }
  for (let y = 3; y <= 11; y++) { for (let x = 9; x <= 13; x++) { setPixel(x, y); } }
  setPixel(10, 2); setPixel(11, 2); setPixel(12, 2);
  setPixel(10, 12); setPixel(11, 12); setPixel(12, 12);
  for (let y = 6; y <= 13; y++) { setPixel(7, y); setPixel(15, y); }
  setPixel(8, 14); setPixel(9, 14); setPixel(10, 14);
  setPixel(12, 14); setPixel(13, 14); setPixel(14, 14);
  setPixel(11, 15); setPixel(11, 16); setPixel(11, 17);
  for (let x = 9; x <= 13; x++) setPixel(x, 18);
  const icon = nativeImage.createFromBuffer(buf, { width: size, height: size, scaleFactor: 1.0 });
  icon.setTemplateImage(true);
  tray = new Tray(icon);
  tray.setToolTip("Voice Typer");

  const contextMenu = Menu.buildFromTemplate([
    {
      label: "Voice Typer",
      enabled: false,
    },
    { type: "separator" },
    {
      label: "Settings...",
      click: () => createSettingsWindow(),
    },
    { type: "separator" },
    {
      label: "Quit",
      click: () => app.quit(),
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function registerGlobalShortcut() {
  const settings = getSettings();
  const shortcut = settings.hotkey || "Option+Space";

  // Unregister all first
  globalShortcut.unregisterAll();

  // We use a toggle approach: press once to start, press again to stop
  globalShortcut.register(shortcut, () => {
    if (!isRecording) {
      startRecording();
    } else {
      stopRecording();
    }
  });
}

function startRecording() {
  const settings = getSettings();
  if (!settings.groqApiKey) {
    createSettingsWindow();
    return;
  }

  isRecording = true;
  mainWindow?.webContents.send("recording-state", true);
}

async function stopRecording() {
  isRecording = false;
  mainWindow?.webContents.send("recording-state", false);
  // The renderer will send back the audio data via IPC
}

// Handle audio data from renderer
ipcMain.handle("audio-recorded", async (_event, audioBuffer: Buffer) => {
  try {
    const settings = getSettings();
    if (!settings.groqApiKey) {
      return { error: "No API key configured" };
    }

    mainWindow?.webContents.send("status", "transcribing");

    // Transcribe with Groq
    let text = await transcribeAudio(audioBuffer, settings.groqApiKey);

    if (!text || text.trim().length === 0) {
      mainWindow?.webContents.send("status", "idle");
      return { error: "No speech detected" };
    }

    // Smart cleanup if enabled
    if (settings.smartCleanup && text.trim().length > 0) {
      mainWindow?.webContents.send("status", "cleaning");
      text = await cleanupText(text, settings.groqApiKey);
    }

    mainWindow?.webContents.send("status", "pasting");

    // Paste at cursor
    await pasteAtCursor(text);

    mainWindow?.webContents.send("status", "idle");
    return { success: true, text };
  } catch (err: any) {
    console.error("Transcription error:", err);
    mainWindow?.webContents.send("status", "error");
    setTimeout(() => {
      mainWindow?.webContents.send("status", "idle");
    }, 2000);
    return { error: err.message };
  }
});

// Settings IPC
ipcMain.handle("get-settings", () => {
  return getSettings();
});

ipcMain.handle("save-settings", (_event, newSettings: Partial<Settings>) => {
  const current = getSettings();
  const updated = { ...current, ...newSettings };
  setSettings(updated);
  registerGlobalShortcut();
  return updated;
});

ipcMain.handle("check-mic-permission", async () => {
  if (process.platform === "darwin") {
    const status = systemPreferences.getMediaAccessStatus("microphone");
    if (status !== "granted") {
      const granted = await systemPreferences.askForMediaAccess("microphone");
      return granted;
    }
    return true;
  }
  return true;
});

// App lifecycle
app.whenReady().then(async () => {
  // Request mic permission on macOS
  if (process.platform === "darwin") {
    const micStatus = systemPreferences.getMediaAccessStatus("microphone");
    if (micStatus !== "granted") {
      await systemPreferences.askForMediaAccess("microphone");
    }
  }

  // Show in Dock with custom icon
  if (app.dock) {
    await app.dock.show();
    const iconPath = path.join(__dirname, "..", "assets", "icon.png");
    try {
      const dockIcon = nativeImage.createFromPath(iconPath);
      if (!dockIcon.isEmpty()) {
        app.dock.setIcon(dockIcon);
      }
    } catch (e) {
      // Icon not found, will use default
    }
  }
  app.setName("Voice Typer");

  createTray();
  createMainWindow();
  registerGlobalShortcut();

  console.log("Voice Typer is running! Press Option+Space to start/stop recording.");
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  // Don't quit when windows close - we live in the tray
});
