import { doc, setDoc, getDoc, collection, query, orderBy, limit, getDocs, where } from 'firebase/firestore';
import { db } from '../config/firebase';
import { COLLECTIONS, POINTS } from '../utils/constants';
import { toDateString } from '../utils/helpers';

/**
 * Get the Monday 00:00 of the current week as ISO string.
 * Used to determine if leaderboard points should reset.
 * @returns {string} ISO date string of this week's Monday.
 */
export function getWeekStart() {
  const now = new Date();
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.getFullYear(), now.getMonth(), diff);
  monday.setHours(0, 0, 0, 0);
  return monday.toISOString();
}

/**
 * Update a user's leaderboard entry in Firestore.
 * Resets weekly points if the current week has changed.
 * @param {string} uid - Firebase user ID.
 * @param {object} data - Leaderboard data fields to merge.
 */
export async function updateLeaderboardEntry(uid, data) {
  const ref = doc(db, COLLECTIONS.LEADERBOARD, uid);
  const currentWeekStart = getWeekStart();

  const snap = await getDoc(ref);
  let existing = snap.exists() ? snap.data() : {};

  // Reset weekly points if new week
  if (existing.weekStart !== currentWeekStart) {
    existing.weeklyPoints = 0;
    existing.weekStart = currentWeekStart;
  }

  await setDoc(ref, {
    ...existing,
    ...data,
    weeklyPoints: (existing.weeklyPoints || 0) + (data.pointsToAdd || 0),
    updatedAt: new Date().toISOString(),
  }, { merge: true });
}

/**
 * Calculate points earned from a test submission.
 * @param {number} score - Test score percentage.
 * @param {boolean} isFirstAttempt - Whether this is the first attempt.
 * @returns {number} Total points earned.
 */
export function calculateTestPoints(score, isFirstAttempt) {
  let pts = 0;
  if (score >= 60) pts += POINTS.MODULE_COMPLETED;
  if (score >= 60 && isFirstAttempt) pts += POINTS.TEST_FIRST_TRY;
  if (score === 100) pts += POINTS.PERFECT_SCORE;
  return pts;
}

/**
 * Calculate streak bonus points.
 * @param {number} streak - Current streak in days.
 * @returns {number} Streak bonus points.
 */
export function calculateStreakPoints(streak) {
  let pts = POINTS.STREAK_DAY;
  if (streak > 0 && streak % 7 === 0) pts += POINTS.SEVEN_DAY_STREAK;
  return pts;
}

/**
 * Fetch the global leaderboard, optionally filtered by domain.
 * @param {string|null} domain - Domain to filter by, or null for all.
 * @param {number} max - Maximum number of entries to fetch.
 * @returns {Promise<Array>} Sorted leaderboard entries.
 */
export async function getLeaderboard(domain = null, max = 50) {
  const ref = collection(db, COLLECTIONS.LEADERBOARD);
  let q;

  if (domain && domain !== 'All') {
    q = query(ref, where('domain', '==', domain), orderBy('weeklyPoints', 'desc'), limit(max));
  } else {
    q = query(ref, orderBy('weeklyPoints', 'desc'), limit(max));
  }

  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
}

/**
 * Get the current user's leaderboard entry.
 * @param {string} uid - Firebase user ID.
 * @returns {Promise<object|null>} The user's entry or null.
 */
export async function getUserLeaderboardEntry(uid) {
  const ref = doc(db, COLLECTIONS.LEADERBOARD, uid);
  const snap = await getDoc(ref);
  return snap.exists() ? { uid: snap.id, ...snap.data() } : null;
}
