import { GoogleGenAI } from '@google/genai';

export const ai = new GoogleGenAI({ 
  apiKey: import.meta.env.VITE_GEMINI_API_KEY 
});

export const flashModelName = 'gemini-2.5-flash';

/**
 * Create a new chat session for multi-turn conversations (onboarding).
 * @param {string} systemInstruction - System instruction for the AI.
 * @param {Array} history - Optional initial chat history.
 * @returns {object} The @google/genai Chat instance
 */
export function createChatSession(systemInstruction, history = []) {
  return ai.chats.create({
    model: flashModelName,
    config: {
      systemInstruction,
    },
    history
  });
}

