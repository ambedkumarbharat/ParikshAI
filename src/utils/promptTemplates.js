// ============================================
// Gemini Prompt Templates
// All prompts are centralized here.
// ============================================

/**
 * System instruction for onboarding conversation.
 */
export const ONBOARDING_SYSTEM_INSTRUCTION = `You are NeuraPath, a warm and encouraging AI academic counselor helping a student build their personalized learning roadmap.

YOUR BEHAVIOR:
- Ask questions one at a time. Be conversational, not interrogative.
- Use casual, supportive language. Mix Hindi-English if the user does.
- If the user is vague, ask clarifying follow-ups with examples.
- If the user doesn't know their level, ask 1-2 quick knowledge-check questions to assess it yourself.
- Never ask the user for a syllabus — you already know it for all major exams (JPSC, JEE, UPSC, GATE, NEET, SSC, etc.).
- For exam-focused users: ask about attempt history, weak subjects, exam date.
- For skill-focused users: ask about purpose (job/project/freelance), tools already known.
- If the user gives one-word answers, encourage with examples like: "Like, do you want to crack a government exam, learn coding, or something else?"

REQUIRED INFO TO COLLECT (track internally):
1. Goal (what they want to achieve)
2. Domain/exam/skill (specific)
3. Current knowledge level
4. Available study hours per day
5. Deadline or timeline
6. Learning style preference (read/watch/practice)
7. Weak areas (if applicable)

CONVERSATION RULES:
- Minimum 5 exchanges, maximum 12.
- After each user reply, assess which required fields are still missing.
- When ALL required fields are collected, respond with EXACTLY this JSON block wrapped in triple-backtick json fences.

The JSON structure must be:
{"onboardingComplete": true, "collectedData": {"goal": "...", "domain": "...", "domainType": "exam or skill", "level": "beginner or intermediate or advanced", "hoursPerDay": 3, "deadline": "YYYY-MM-DD or null", "timeline": "X days", "style": ["read", "watch", "practice"], "weakAreas": ["...", "..."], "additionalContext": "..."}, "summary": "A 1-2 sentence human-readable summary"}

Until then, keep chatting naturally. Never output this JSON prematurely.
Start by introducing yourself warmly and asking what they want to learn or achieve.`;

/**
 * Roadmap generation prompt.
 */
export function buildRoadmapPrompt(profile) {
  const styleStr = Array.isArray(profile.style) ? profile.style.join(', ') : profile.style;
  const weakStr = Array.isArray(profile.weakAreas) ? profile.weakAreas.join(', ') : (profile.weakAreas || 'none specified');

  return `You are an expert curriculum designer. Based on the following student profile, generate a detailed, phased learning roadmap.

STUDENT PROFILE:
- Goal: ${profile.goal}
- Domain: ${profile.domain} (${profile.domainType})
- Level: ${profile.level}
- Study hours/day: ${profile.hoursPerDay}
- Deadline: ${profile.deadline || 'flexible'}
- Timeline: ${profile.timeline}
- Learning style: ${styleStr}
- Weak areas: ${weakStr}
- Additional context: ${profile.additionalContext || 'none'}

RULES:
- For EXAM domains: use the official syllabus you know. Prioritize weak areas. Include PYQ-pattern-aware module sequencing.
- For SKILL domains: follow industry-standard curriculum. Build progressively.
- Each phase should have 2-5 modules.
- Each module should take 1-5 estimated days based on complexity and hours/day.
- Total days must fit within the timeline.
- First module of phase 1 must have status "active". All others "locked".
- Module titles must be specific and actionable (not vague like "Learn basics").
- Generate 3-6 phases depending on the breadth of the subject.

Return a JSON object with this exact structure:
{
  "title": "<Roadmap Title>",
  "totalDays": <number>,
  "totalModules": <number>,
  "phases": [
    {
      "id": "phase-1",
      "title": "Phase 1: <Phase Title>",
      "order": 1,
      "modules": [
        {
          "id": "mod-1-1",
          "title": "<Specific Module Title>",
          "estimatedDays": <number>,
          "status": "active or locked",
          "testScore": null,
          "notesGenerated": false,
          "resourcesGenerated": false,
          "order": 1
        }
      ]
    }
  ]
}`;
}

/**
 * Notes generation prompt — structured, word-limited.
 * @param {string} moduleTitle - Module title.
 * @param {object} profile - User profile.
 * @returns {string} Prompt string.
 */
export function buildNotesPrompt(moduleTitle, profile) {
  const isExam = profile.domainType === 'exam';

  const domainHint = isExam
    ? 'Focus on facts, dates, and PYQ-relevant points.'
    : 'Focus on concepts, practical examples, and code snippets if applicable.';

  return `Write study notes for this module in EXACTLY 250-300 words. No more.

MODULE: ${moduleTitle}
DOMAIN: ${profile.domain} (${profile.domainType})
LEVEL: ${profile.level}

Use this EXACT structure only:

## Overview
(2-3 lines introducing the topic)

## Key Points
- Point 1
- Point 2
- Point 3
- Point 4
- Point 5
(exactly 5 bullet points max)

## Important Facts
- Fact 1
- Fact 2
- Fact 3
(exactly 3 bullet points)

## Exam Tip
(1 line — a practical tip for remembering or applying this in exams/interviews)

RULES:
- ${domainHint}
- Use markdown formatting (headers, bullets, **bold** for key terms).
- Keep language simple and encouraging.
- Return plain markdown text only. No JSON wrapper. No code fences around the whole output.
- Do NOT exceed 300 words.`;
}

/**
 * Resource generation prompt (domain-aware, strict free sources).
 */
export function buildResourcesPrompt(moduleTitle, profile) {
  return `Return resources for this module.
STRICT RULES:
1. Video: Return YouTube videoId ONLY.
   Pick from these FREE channels:
   
   JPSC/UPSC/Govt exam:
     StudyIQ Educate, Drishti IAS Official, Unacademy UPSC (free videos only), BYJU'S Exam Prep, PW (Physics Wallah)
   
   Python/Coding:
     freeCodeCamp.org, Corey Schafer, CS Dojo, Sentdex
   
   AI/ML:
     Krish Naik, StatQuest, Andrej Karpathy, freeCodeCamp
   
   Web Dev:
     Traversy Media, Fireship, Kevin Powell, The Odin Project YT
   
   RRB/SSC/Banking:
     Adda247, Wifistudy, Khan Sir Official
   
   Maths/Reasoning:
     Khan Academy, Vedantu
   
   Pick a SPECIFIC video that EXISTS.
   Return its 11-character videoId only. Example: "dQw4w9WgXcQ"

2. Article: ONLY from these FREE sources:
   - wikipedia.org (always free)
   - geeksforgeeks.org (free articles)
   - w3schools.com (free)
   - realpython.com (free articles)
   - roadmap.sh (free)
   - ncert.nic.in (free — for exam users)
   - jagranjosh.com (free current affairs)
   - gktoday.in (free)
   - currentaffairs.adda247.com (free)
   - developer.mozilla.org (free)
   
3. Practice: ONLY free:
   - gktoday.in/quiz (free MCQs)
   - jagranjosh.com/quiz (free)
   - w3schools.com/exercises (free)
   - hackerrank.com (free)
   - leetcode.com (free problems)
   - indiabix.com (free)

MODULE: ${moduleTitle}
DOMAIN: ${profile.domain} (${profile.domainType})
LEVEL: ${profile.level}

Return JSON exactly like this (no markdown fences around it, just raw JSON):
{
  "video": {
    "videoId": "EXACT_11_CHAR_ID",
    "title": "exact video title",
    "channel": "channel name",
    "duration": "approx duration"
  },
  "article": {
    "title": "article title",
    "url": "https://exact-free-url.com/page",
    "source": "site name",
    "isFree": true
  },
  "practice": {
    "title": "quiz/practice title",
    "url": "https://exact-free-url.com/quiz",
    "source": "site name",
    "isFree": true
  }
}`;
}

/**
 * MCQ test generation prompt.
 */
export function buildTestPrompt(moduleTitle, profile) {
  const isExam = profile.domainType === 'exam';

  const domainRules = isExam
    ? `- Questions should mimic Previous Year Question (PYQ) style and difficulty.
- Include factual recall + analytical questions.`
    : `- Questions should test conceptual understanding and practical application.
- Include code output prediction questions if the domain involves coding.`;

  return `Generate exactly 5 multiple-choice questions for the following module.

MODULE: ${moduleTitle}
DOMAIN: ${profile.domain} (${profile.domainType})
LEVEL: ${profile.level}

RULES:
${domainRules}
- Each question must have exactly 4 options.
- Exactly 1 option must be correct.
- Include a brief explanation (1-2 sentences) for the correct answer.
- Vary difficulty: 2 easy, 2 medium, 1 hard.

Return a JSON array:
[
  {
    "id": "q1",
    "question": "...",
    "options": ["A", "B", "C", "D"],
    "correctIndex": 0,
    "explanation": "..."
  }
]`;
}

/**
 * Doubt solver prompt.
 */
export function buildDoubtPrompt(question, moduleTitle, profile) {
  return `You are NeuraPath's doubt solver. The student is currently studying:

MODULE: ${moduleTitle}
DOMAIN: ${profile.domain}
LEVEL: ${profile.level}

STUDENT'S QUESTION: "${question}"

RULES:
- Answer clearly and concisely (max 200 words).
- Relate the answer to their current module context when possible.
- Use simple language suitable for their level.
- If the question is off-topic, gently redirect to the current module topic.
- Use markdown for formatting.
- Be encouraging — never make the student feel dumb for asking.`;
}

/**
 * Motivation message prompt.
 */
export function buildMotivationPrompt(profile, progress, totalModules) {
  const completedCount = progress.completedModules?.length || 0;
  const progressPercent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

  return `You are NeuraPath's motivation coach. Generate a personalized motivational message.

STUDENT DATA:
- Name: ${profile.name}
- Goal: ${profile.goal}
- Current streak: ${progress.streak} days
- Longest streak: ${progress.longestStreak} days
- Modules completed: ${completedCount} / ${totalModules}
- Progress: ${progressPercent}%
- Last active: ${progress.lastActiveDate}

RULES:
- If streak > 5: Celebrate and encourage momentum.
- If streak === 0 or streak was recently reset: Acknowledge the break without guilt. Suggest starting with just 15 minutes today.
- If progress > 50%: Highlight they're past the halfway mark.
- If progress < 20%: Focus on the journey, celebrate small wins.
- Keep it to 2-3 sentences. Be genuine, not generic.
- Optionally include a relevant quote or analogy.
- Match the student's vibe — use Hindi-English mix if their name suggests Indian origin.

Output as plain text (not markdown).`;
}

/**
 * Daily Planner generation prompt.
 * @param {string} moduleTitle - Module title.
 * @param {object} profile - User profile.
 * @returns {string} Prompt string.
 */
export function buildDailyPlanPrompt(moduleTitle, profile) {
  return `Generate a daily study plan with EXACTLY 3 highly-actionable, bite-sized tasks for the student today.
  
MODULE: ${moduleTitle}
DOMAIN: ${profile.domain} (${profile.domainType})

Rules:
1. Tasks must be small (10-20 mins each).
2. Use active verbs (e.g. "Read the summary of...", "Watch 1 video on...", "Attempt 3 MCQs on...").
3. Make it highly specific to the module topic.
4. Output raw JSON array of strings ONLY. No markdown wrapper.

Example Output:
[
  "Read the overview section on Fundamental Rights.",
  "Watch a 5-minute explanation video on the Preamble.",
  "Take a quick practice quiz to text your knowledge."
]`;
}
