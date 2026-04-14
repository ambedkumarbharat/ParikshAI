import { ai, flashModelName, createChatSession } from '../config/gemini';
import {
  ONBOARDING_SYSTEM_INSTRUCTION,
  buildRoadmapPrompt,
  buildNotesPrompt,
  buildResourcesPrompt,
  buildTestPrompt,
  buildDoubtPrompt,
  buildMotivationPrompt,
  buildDailyPlanPrompt,
} from '../utils/promptTemplates';

// ============================================
// Rate-limiting queue
// ============================================

let requestTimestamps = [];
const MAX_RPM = 14;

async function waitForRateLimit() {
  const now = Date.now();
  requestTimestamps = requestTimestamps.filter((t) => now - t < 60000);

  if (requestTimestamps.length >= MAX_RPM) {
    const oldestInWindow = requestTimestamps[0];
    const waitMs = 60000 - (now - oldestInWindow) + 200;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }

  requestTimestamps.push(Date.now());
}

async function callWithRetry(fn, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await waitForRateLimit();
      return await fn();
    } catch (err) {
      const is429 = 
        err?.status === 429 ||
        err?.code === 429 ||
        err?.message?.includes('RESOURCE_EXHAUSTED') ||
        err?.message?.includes('quota') ||
        err?.message?.includes('rateLimitExceeded');

      const is500 = 
        err?.status >= 500 ||
        err?.message?.includes('INTERNAL') ||
        err?.message?.includes('UNAVAILABLE');

      const isLast = i === maxRetries - 1;

      if (isLast) throw err;

      if (is429) {
        const backoff = 2000 * Math.pow(2, i);
        console.warn(`Rate limited (attempt ${i + 1}). Retrying in ${backoff}ms...`);
        await new Promise((r) => setTimeout(r, backoff));
      } else if (is500) {
        // Transient server error — short wait
        console.warn(`AI server error (attempt ${i + 1}):`, err?.message || err);
        await new Promise((r) => setTimeout(r, 1500));
      } else {
        // Unknown error — short wait
        console.warn(`Gemini error (attempt ${i + 1}):`, err?.message || err);
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }
}

export function safeParseJSON(text, fallback = null) {
  try {
    const cleaned = text
      .replace(/```json\n?/g, '')
      .replace(/```\n?/g, '')
      .trim();
    return JSON.parse(cleaned);
  } catch (e) {
    console.error('JSON parse failed:', e);
    return fallback;
  }
}

// ============================================
// 1. Onboarding Chat Session
// ============================================

export function startOnboardingChat() {
  return createChatSession(ONBOARDING_SYSTEM_INSTRUCTION);
}

export async function sendOnboardingMessage(chatSession, userMessage) {
  return callWithRetry(async () => {
    // chatSession.sendMessage correctly delegates to ai.chats in @google/genai
    const response = await chatSession.sendMessage({ message: userMessage });
    return response.text;
  });
}

// ============================================
// 2. Roadmap Generation
// ============================================

export async function generateRoadmap(profileData) {
  return callWithRetry(async () => {
    const prompt = buildRoadmapPrompt(profileData);
    const response = await ai.models.generateContent({
      model: flashModelName,
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });
    const parsed = safeParseJSON(response.text);
    if (!parsed) throw new Error('Roadmap JSON parse failed');
    return parsed;
  });
}

// ============================================
// 3. Notes Generation
// ============================================

export async function generateNotes(moduleTitle, profile) {
  return callWithRetry(async () => {
    const prompt = buildNotesPrompt(moduleTitle, profile);
    const response = await ai.models.generateContent({
      model: flashModelName,
      contents: prompt,
    });
    return response.text;
  });
}

// ============================================
// 4. Resource Generation (domain-aware)
// ============================================

export async function generateResources(moduleTitle, profile) {
  return callWithRetry(async () => {
    const prompt = buildResourcesPrompt(moduleTitle, profile);
    const response = await ai.models.generateContent({
      model: flashModelName,
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });
    const parsed = safeParseJSON(response.text);
    if (!parsed) throw new Error('Resources JSON parse failed');
    return parsed;
  });
}

// ============================================
// 5. MCQ Test Generation
// ============================================

export async function generateTest(moduleTitle, profile, resources = null) {
  return callWithRetry(async () => {
    const prompt = buildTestPrompt(moduleTitle, profile, resources);
    const response = await ai.models.generateContent({
      model: flashModelName,
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });
    const parsed = safeParseJSON(response.text);
    if (!parsed) throw new Error('Test JSON parse failed');
    return parsed;
  });
}

// ============================================
// 6. Doubt Solver (Multimodal supported)
// ============================================

/**
 * Answer a student's doubt in context. Accepts text and optional inline image.
 * @param {string} question - The student's question.
 * @param {string} moduleTitle - Current module title.
 * @param {object} profile - User profile data.
 * @param {object|null} imagePart - Object shaped like { inlineData: { data: base64, mimeType } }
 * @returns {Promise<string>} Answer text.
 */
export async function solveDoubt(question, moduleTitle, profile, imagePart = null) {
  return callWithRetry(async () => {
    let contents = [buildDoubtPrompt(question, moduleTitle, profile)];
    if (imagePart) {
      // Adding multimodal part
      contents.push(imagePart);
    }
    const response = await ai.models.generateContent({
      model: flashModelName,
      contents,
    });
    return response.text;
  });
}

// ============================================
// 7. Motivation Message
// ============================================

export async function getMotivation(profile, progress, totalModules) {
  return callWithRetry(async () => {
    const prompt = buildMotivationPrompt(profile, progress, totalModules);
    const response = await ai.models.generateContent({
      model: flashModelName,
      contents: prompt,
    });
    return response.text;
  });
}

// ============================================
// 8. Daily Planner Generation
// ============================================

export async function generateDailyPlan(moduleTitle, profile) {
  return callWithRetry(async () => {
    const prompt = buildDailyPlanPrompt(moduleTitle, profile);
    const response = await ai.models.generateContent({
      model: flashModelName,
      contents: prompt,
      config: { responseMimeType: 'application/json' }
    });
    const parsed = safeParseJSON(response.text);
    if (!parsed || !Array.isArray(parsed)) throw new Error('Daily Plan JSON parse failed');
    return parsed;
  });
}
