import { clipboard } from "electron";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

/**
 * Paste text at the current cursor position on macOS.
 *
 * Strategy:
 * 1. Save current clipboard contents
 * 2. Put our text on the clipboard
 * 3. Simulate Cmd+V via AppleScript
 * 4. Restore original clipboard contents
 */
export async function pasteAtCursor(text: string): Promise<void> {
  // Save current clipboard
  const previousClipboard = clipboard.readText();

  // Set our text
  clipboard.writeText(text);

  // Small delay to ensure clipboard is ready
  await new Promise((resolve) => setTimeout(resolve, 50));

  // Use AppleScript to simulate Cmd+V
  const script = `
    tell application "System Events"
      keystroke "v" using command down
    end tell
  `;

  try {
    await execAsync(`osascript -e '${script}'`);
  } catch (err) {
    console.error("Paste error:", err);
    // If AppleScript fails, the text is still on clipboard
    // User can manually paste
    throw new Error(
      "Could not paste automatically. The text is on your clipboard - you can paste manually with Cmd+V."
    );
  }

  // Restore previous clipboard after a delay
  setTimeout(() => {
    clipboard.writeText(previousClipboard);
  }, 500);
}
