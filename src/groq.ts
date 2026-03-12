import Groq from "groq-sdk";

/**
 * Transcribe audio buffer using Groq's Whisper API
 */
export async function transcribeAudio(
  audioBuffer: Buffer,
  apiKey: string
): Promise<string> {
  const groq = new Groq({ apiKey });

  // Convert Buffer to a File-like object for the SDK
  const file = new File([audioBuffer], "recording.webm", {
    type: "audio/webm",
  });

  const transcription = await groq.audio.transcriptions.create({
    file: file,
    model: "whisper-large-v3-turbo",
    language: "en",
    response_format: "text",
    temperature: 0.0,
    prompt: "Clean, fluent speech without filler words.",
  });

  // The response is the text string when format is "text"
  return (transcription as any).text || (transcription as unknown as string);
}

/**
 * Clean up transcribed text using Groq's LLM
 * Removes filler words, stuttering, and cleans up grammar
 */
export async function cleanupText(
  rawText: string,
  apiKey: string
): Promise<string> {
  const groq = new Groq({ apiKey });

  const completion = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      {
        role: "system",
        content: `You are a speech-to-text cleanup assistant. Your job is to clean up transcribed speech while preserving the speaker's meaning and intent exactly.

Rules:
- ALWAYS remove ALL filler words and verbal tics: "um", "uh", "umm", "uhh", "hmm", "er", "ah", "like" (when filler), "you know", "I mean", "so" (when filler at start), "basically", "actually" (when filler), "right", "okay so", "well" (when filler)
- Fix stuttering and repeated words (e.g., "I I I want" → "I want")
- Remove false starts (e.g., "I was going to— I decided to go" → "I decided to go")
- Fix obvious grammar issues caused by speech patterns
- Maintain the speaker's tone, vocabulary, and style
- Do NOT add new words or change the meaning
- Do NOT make the text more formal than it was
- Do NOT add punctuation that changes meaning
- If the text is already clean, return it unchanged
- Return ONLY the cleaned text, nothing else`,
      },
      {
        role: "user",
        content: rawText,
      },
    ],
    temperature: 0.1,
    max_tokens: 2048,
  });

  return completion.choices[0]?.message?.content?.trim() || rawText;
}
