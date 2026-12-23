export interface GenerationOptions {
  temperature?: number;
  maxTokens?: number;
  systemInstruction?: string;
}

export interface AiProvider {
  generateText(prompt: string, options?: GenerationOptions): Promise<string>;
}

export class GeminiProvider implements AiProvider {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generateText(prompt: string, options?: GenerationOptions): Promise<string> {
    if (!this.apiKey) {
      return "AI Provider Offline: Missing API Key.";
    }
    try {
      const { GoogleGenAI } = require('@google/generative-ai');
      const ai = new GoogleGenAI({ apiKey: this.apiKey });
      const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
      
      const result = await model.generateContent({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: options?.temperature ?? 0.2,
          maxOutputTokens: options?.maxTokens ?? 1000,
        },
        systemInstruction: options?.systemInstruction,
      });
      return result.response.text();
    } catch (err: any) {
      return `AI Generation Error: ${err.message}`;
    }
  }
}

export class MockAiProvider implements AiProvider {
  async generateText(prompt: string): Promise<string> {
    return `[Mock AI Response for: "${prompt.substring(0, 30)}..."]`;
  }
}
