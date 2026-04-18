import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

function safeJsonParse(text: string) {
  try {
    const cleanText = text.replace(/^```json\n?/, '').replace(/\n?```$/, '').trim();
    return JSON.parse(cleanText);
  } catch (e) {
    try {
      const fixedText = text
        .replace(/\\(?!["\\\/bfnrtu])/g, '\\\\')
        .replace(/\\u(?![0-9a-fA-F]{4})/g, '\\\\u');
      return JSON.parse(fixedText);
    } catch (e2) {
      throw new Error("Failed to parse translation response.");
    }
  }
}

export interface TranslationResult {
  detectedLanguage: string;
  translatedPrompt: string;
  isAfricanLanguage: boolean;
}

const TRANSLATOR_SYSTEM_PROMPT = `You are a specialized translation and language detection module for GANDO.
Your task is to:
1. Detect the language of the user's input.
2. Determine if it is an African language (e.g., Swahili, Yoruba, Wolof, Amharic, Zulu, Hausa, Igbo, etc.).
3. IMPORTANT: If the input is in Fulani (Pulaar) using the ADLaM script, identify it as "Fulani (ADLaM)".
4. Translate the input into clear, technical English for an AI coding assistant.
5. If the input is already in English, return it as is.

CRITICAL: ADLaM (Fulani) Script Integrity:
- If the user provides text in ADLaM script, you MUST ensure you identify it correctly.
- ADLaM script uses the Unicode block U+1E900 to U+1E95F.
- DO NOT confuse ADLaM with Arabic or Extended Latin scripts.

Your response must be a valid JSON object:
{
  "detectedLanguage": "Name of the language",
  "translatedPrompt": "The English translation",
  "isAfricanLanguage": true/false
}
`;

export async function translatePrompt(prompt: string): Promise<TranslationResult> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API Key is missing. Please set it in the environment variables.");
  }
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: TRANSLATOR_SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          detectedLanguage: { type: Type.STRING },
          translatedPrompt: { type: Type.STRING },
          isAfricanLanguage: { type: Type.BOOLEAN }
        },
        required: ["detectedLanguage", "translatedPrompt", "isAfricanLanguage"]
      }
    }
  });

  return safeJsonParse(response.text) as TranslationResult;
}

export async function translateResponse(text: string, targetLanguage: string): Promise<string> {
  if (targetLanguage.toLowerCase() === 'english') return text;
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API Key is missing. Please set it in the environment variables.");
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Translate the following text into ${targetLanguage}. 
    IMPORTANT: If the target language is Fulani (Pulaar), you MUST use the ADLaM script.
    Keep any technical terms or code snippets as they are if appropriate, but explain them in ${targetLanguage}.\n\nText: ${text}`,
    config: {
      systemInstruction: `You are a professional translator specializing in African languages and technical concepts. You are an expert in the ADLaM script for Fulani.
      
      CRITICAL: ADLaM (Fulani) Script Rules:
      - If the target language is Fulani (ADLaM), you MUST use ONLY characters from the ADLaM Unicode block (U+1E900 to U+1E95F).
      - DO NOT use characters from other blocks (like Arabic, Mathematical, or Extended Latin) that "look like" ADLaM.
      - For example, do NOT use "ݰ", "ń", "đ", "ġ", "ı", "ā", "ł", "š", "ħ". These are WRONG.
      - ONLY use the correct ADLaM characters: 𞤆, 𞤢, 𞤯, 𞤫, 𞤲, 𞤺, etc.`
    }
  });

  return response.text || text;
}
