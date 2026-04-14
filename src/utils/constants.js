/**
 * Firestore collection/document path constants.
 */
export const COLLECTIONS = {
  USERS: 'users',
  PROFILE: 'profile',
  ROADMAP: 'roadmap',
  PROGRESS: 'progress',
  MODULE_CONTENT: 'moduleContent',
  LEADERBOARD: 'leaderboard',
  DAILY_PLAN: 'dailyPlan',
};

/**
 * Points system for leaderboard.
 */
export const POINTS = {
  MODULE_COMPLETED: 50,
  TEST_FIRST_TRY: 30,
  STREAK_DAY: 10,
  PERFECT_SCORE: 20,
  SEVEN_DAY_STREAK: 100,
};

/**
 * Anonymous ID word lists for leaderboard display names.
 */
export const ANONYMOUS_ID = {
  ADJECTIVES: ['Swift', 'Silent', 'Brave', 'Sharp', 'Calm', 'Bold', 'Wise', 'Keen'],
  NOUNS: ['Learner', 'Scholar', 'Seeker', 'Thinker', 'Builder', 'Warrior'],
  NUM_MIN: 1000,
  NUM_MAX: 9999,
};

/**
 * Domain filter options for leaderboard.
 */
export const LEADERBOARD_DOMAINS = ['All', 'JPSC', 'UPSC', 'Python', 'AI', 'RRB', 'Web', 'DSA'];

/**
 * Profile document ID (single doc per user sub-collection).
 */
export const PROFILE_DOC_ID = 'data';
export const ROADMAP_DOC_ID = 'data';
export const PROGRESS_DOC_ID = 'data';

/**
 * Module status constants.
 */
export const MODULE_STATUS = {
  LOCKED: 'locked',
  ACTIVE: 'active',
  COMPLETED: 'completed',
  FAILED: 'failed',
};

/**
 * Test pass threshold (percentage).
 */
export const TEST_PASS_THRESHOLD = 60;

/**
 * Onboarding conversation limits.
 */
export const ONBOARDING = {
  MIN_EXCHANGES: 5,
  MAX_EXCHANGES: 12,
};

/**
 * Chat modes for floating chat.
 */
export const CHAT_MODES = {
  DOUBT: 'doubt',
  MOTIVATION: 'motivation',
  EXTRA_TEST: 'extraTest',
};

/**
 * Rate limiting (requests per minute for Gemini free tier).
 */
export const GEMINI_RATE_LIMIT = {
  MAX_RPM: 14,
  BACKOFF_BASE_MS: 1000,
  MAX_RETRIES: 3,
};
