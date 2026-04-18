import { GoogleGenAI, Type } from "@google/genai";
import { GenerationResult } from "../types";
import { translatePrompt, translateResponse } from "./translationService";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

function safeJsonParse(text: string) {
  try {
    // Remove markdown code blocks if present
    const cleanText = text.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    return JSON.parse(cleanText);
  } catch (e) {
    console.error("JSON Parse Error. Raw text:", text);
    // If it fails, try to fix common issues like unescaped backslashes
    try {
      const fixedText = text
        .replace(/\\(?!["\\\/bfnrtu])/g, '\\\\') // Escape backslashes that aren't part of a valid escape sequence
        .replace(/\\u(?![0-9a-fA-F]{4})/g, '\\\\u'); // Fix invalid \u sequences
      return JSON.parse(fixedText);
    } catch (e2) {
      throw new Error("Failed to parse AI response. Please try again.");
    }
  }
}

const GENERATOR_SYSTEM_PROMPT = `You are GANDO, an African-language-first AI app builder.
Your goal is to build high-quality web applications.

When a user provides a prompt:
1. Generate a complete, working single-file web application using HTML, Tailwind CSS, and vanilla JavaScript.
2. IMPORTANT: All UI text, labels, buttons, and content within the generated code MUST be in the target language specified (e.g., Fulani in ADLaM script, Swahili, etc.).
3. Provide a clear, simple explanation of what the app does and how it works.
4. Provide a short, catchy name for the project.

Guidelines for Code:
- Use Tailwind CSS for styling.
- Use Lucide icons if needed (via CDN: https://unpkg.com/lucide@latest).
- Ensure the app is responsive and mobile-friendly.
- The code should be self-contained in one string.

CRITICAL: ADLaM (Fulani) Script Rules:
- If the language is Fulani (ADLaM), you MUST use ONLY characters from the ADLaM Unicode block (U+1E900 to U+1E95F).
- DO NOT use characters from other blocks (like Arabic, Mathematical, or Extended Latin) that "look like" ADLaM.
- For example, do NOT use "ݰ", "ń", "đ", "ġ", "ı", "ā", "ł", "š", "ħ". These are WRONG.
- ONLY use the correct ADLaM characters: 𞤆, 𞤢, 𞤯, 𞤫, 𞤲, 𞤺, etc.
- You MUST include the following font import in the <head>:
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Adlam&display=swap" rel="stylesheet">
- Apply font-family: 'Noto Sans Adlam', sans-serif; to the body or all relevant elements.
- Ensure the text direction is Left-to-Right (LTR) for ADLaM.

CRITICAL: Incremental Updates:
- If "Current Code" is provided, you MUST perform an INCREMENTAL update.
- Do NOT rewrite the entire app from scratch unless specifically asked.
- Preserve the existing layout, color scheme, and structure. Only add, remove, or modify the specific parts requested by the user.
- If the user asks for "one thing", only change that one thing.

Your response must be a valid JSON object:
{
  "name": "Project Name",
  "code": "Full HTML/CSS/JS code",
  "explanation": "Explanation in English"
}
`;

export async function generateProject(
  prompt: string, 
  language: string, 
  onStatus?: (status: string) => void
): Promise<GenerationResult> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API Key is missing. Please set it in the environment variables.");
  }

  // 1. Detect and Translate
  onStatus?.("Detecting language and translating prompt...");
  const translation = await translatePrompt(prompt);
  
  // 2. Generate
  onStatus?.(`Generating ${translation.detectedLanguage} app...`);
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Target Language for UI: ${translation.detectedLanguage}\n\nUser Prompt (Translated to English for logic): ${translation.translatedPrompt}`,
    config: {
      systemInstruction: GENERATOR_SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          code: { type: Type.STRING },
          explanation: { type: Type.STRING }
        },
        required: ["name", "code", "explanation"]
      }
    }
  });

  const result = safeJsonParse(response.text) as GenerationResult;

  // 3. Translate Back
  onStatus?.(`Translating explanation back to ${translation.detectedLanguage}...`);
  const [finalExplanation, finalName] = await Promise.all([
    translateResponse(result.explanation, translation.detectedLanguage),
    translateResponse(result.name, translation.detectedLanguage)
  ]);
  
  return {
    ...result,
    explanation: finalExplanation,
    name: finalName
  };
}

export async function editProject(
  prompt: string, 
  currentCode: string, 
  history: any[], 
  language: string,
  onStatus?: (status: string) => void
): Promise<GenerationResult> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API Key is missing. Please set it in the environment variables.");
  }

  // 1. Detect and Translate
  onStatus?.("Detecting language and translating prompt...");
  const translation = await translatePrompt(prompt);
  
  const historyText = history.map(m => `${m.role}: ${m.content}`).join("\n");
  
  // 2. Generate Edit
  onStatus?.(`Applying changes to your ${translation.detectedLanguage} app...`);
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Target Language for UI: ${translation.detectedLanguage}\n\nCurrent Code:\n${currentCode}\n\nChat History:\n${historyText}\n\nUser Request (Translated to English for logic): ${translation.translatedPrompt}`,
    config: {
      systemInstruction: GENERATOR_SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          code: { type: Type.STRING },
          explanation: { type: Type.STRING }
        },
        required: ["name", "code", "explanation"]
      }
    }
  });

  const result = safeJsonParse(response.text) as GenerationResult;

  // 3. Translate Back
  onStatus?.(`Translating explanation back to ${translation.detectedLanguage}...`);
  const [finalExplanation, finalName] = await Promise.all([
    translateResponse(result.explanation, translation.detectedLanguage),
    translateResponse(result.name, translation.detectedLanguage)
  ]);
  
  return {
    ...result,
    explanation: finalExplanation,
    name: finalName
  };
}

export async function transcribeAudio(
  base64Audio: string,
  mimeType: string,
  targetLanguage: string
): Promise<string> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            data: base64Audio,
            mimeType: mimeType
          }
        },
        {
          text: `Transcribe this audio exactly as spoken. The language is ${targetLanguage}. If you cannot transcribe it, return an empty string. Only return the transcribed text.`
        }
      ]
    }
  });

  return response.text?.trim() || "";
}
