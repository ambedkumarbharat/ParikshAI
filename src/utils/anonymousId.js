import { ANONYMOUS_ID } from './constants';

/**
 * Generate a unique anonymous display name for the leaderboard.
 * Format: "Adjective Noun #XXXX" (e.g. "Swift Scholar #4821")
 * Called once on first login — stored in profile and never changes.
 * @returns {string} The generated anonymous identifier.
 */
export function generateAnonymousId() {
  const adj = ANONYMOUS_ID.ADJECTIVES[Math.floor(Math.random() * ANONYMOUS_ID.ADJECTIVES.length)];
  const noun = ANONYMOUS_ID.NOUNS[Math.floor(Math.random() * ANONYMOUS_ID.NOUNS.length)];
  const num = Math.floor(ANONYMOUS_ID.NUM_MIN + Math.random() * (ANONYMOUS_ID.NUM_MAX - ANONYMOUS_ID.NUM_MIN));
  return `${adj} ${noun} #${num}`;
}
