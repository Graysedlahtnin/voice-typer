import * as fs from "fs";
import * as path from "path";
import { app } from "electron";

export interface Settings {
  groqApiKey: string;
  hotkey: string;
  smartCleanup: boolean;
  language: string;
}

const defaultSettings: Settings = {
  groqApiKey: "",
  hotkey: "Option+Space",
  smartCleanup: true,
  language: "en",
};

function getSettingsPath(): string {
  const userDataPath = app.getPath("userData");
  return path.join(userDataPath, "voice-typer-settings.json");
}

export function getSettings(): Settings {
  try {
    const settingsPath = getSettingsPath();
    if (fs.existsSync(settingsPath)) {
      const data = fs.readFileSync(settingsPath, "utf-8");
      return { ...defaultSettings, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error("Error reading settings:", err);
  }
  return { ...defaultSettings };
}

export function setSettings(settings: Settings): void {
  try {
    const settingsPath = getSettingsPath();
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2));
  } catch (err) {
    console.error("Error saving settings:", err);
  }
}
