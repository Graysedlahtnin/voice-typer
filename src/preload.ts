import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("voiceTyper", {
  // Recording
  onRecordingState: (callback: (recording: boolean) => void) => {
    ipcRenderer.on("recording-state", (_event, recording) => callback(recording));
  },
  onStatus: (callback: (status: string) => void) => {
    ipcRenderer.on("status", (_event, status) => callback(status));
  },
  sendAudio: (buffer: ArrayBuffer) => {
    return ipcRenderer.invoke("audio-recorded", Buffer.from(buffer));
  },

  // Settings
  getSettings: () => ipcRenderer.invoke("get-settings"),
  saveSettings: (settings: any) => ipcRenderer.invoke("save-settings", settings),
  checkMicPermission: () => ipcRenderer.invoke("check-mic-permission"),
});
