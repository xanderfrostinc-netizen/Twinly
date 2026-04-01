import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const geminiService = {
  async analyzeResonance(userA: any, userB: any) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the niche resonance between two users:
      User A: ${JSON.stringify(userA.interests)}
      User B: ${JSON.stringify(userB.interests)}
      
      Calculate a resonance score from 0 to 100 based on niche behavioral data (5x weight) vs demographics (1x weight).
      Provide a brief explanation of why they match.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            explanation: { type: Type.STRING }
          },
          required: ["score", "explanation"]
        }
      }
    });
    return JSON.parse(response.text);
  },

  async aiGuardian(message: string) {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-lite-preview",
      contents: `Analyze this message for harassment or safety violations: "${message}"`,
      config: {
        systemInstruction: "You are an adversarial safety layer. Detect harassment within encrypted streams using local metadata analysis. Return 'safe' or 'flagged'.",
      }
    });
    return response.text.trim().toLowerCase();
  },

  async translate(text: string, targetLanguage: string) {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Translate the following text to ${targetLanguage}: "${text}"`,
      config: {
        systemInstruction: "You are a real-time translation engine. Provide only the translated text, no other commentary.",
      }
    });
    return response.text.trim();
  },

  async generateAvatar(prompt: string, aesthetic: string) {
    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: `A high-quality, unique AI avatar for a user profile. Style: ${aesthetic}. Details: ${prompt}. Cinematic lighting, intricate details, artistic composition.`,
      config: {
        numberOfImages: 1,
        outputMimeType: 'image/png',
        aspectRatio: '1:1',
      },
    });

    const base64EncodeString: string = response.generatedImages[0].image.imageBytes;
    return `data:image/png;base64,${base64EncodeString}`;
  }
};
