import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { COLLECTIONS, PROFILE_DOC_ID, ROADMAP_DOC_ID, PROGRESS_DOC_ID } from '../utils/constants';
import { toDateString } from '../utils/helpers';

// ============================================
// Profile
// ============================================

/**
 * Get user profile from Firestore.
 */
export async function getUserProfile(uid) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.PROFILE, PROFILE_DOC_ID);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

/**
 * Save or update user profile.
 */
export async function saveUserProfile(uid, profileData) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.PROFILE, PROFILE_DOC_ID);
  await setDoc(ref, {
    ...profileData,
    updatedAt: new Date().toISOString(),
  }, { merge: true });
}

// ============================================
// Roadmap
// ============================================

/**
 * Get user roadmap from Firestore.
 */
export async function getUserRoadmap(uid) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.ROADMAP, ROADMAP_DOC_ID);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

/**
 * Save the generated roadmap.
 */
export async function saveUserRoadmap(uid, roadmapData) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.ROADMAP, ROADMAP_DOC_ID);
  await setDoc(ref, {
    ...roadmapData,
    generatedAt: new Date().toISOString(),
  });
}

/**
 * Update a specific module's status/score in the roadmap.
 */
export async function updateModuleInRoadmap(uid, roadmapData) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.ROADMAP, ROADMAP_DOC_ID);
  await setDoc(ref, roadmapData);
}

// ============================================
// Progress
// ============================================

/**
 * Get user progress from Firestore.
 */
export async function getUserProgress(uid) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.PROGRESS, PROGRESS_DOC_ID);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

/**
 * Initialize progress for a new user.
 */
export async function initializeProgress(uid) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.PROGRESS, PROGRESS_DOC_ID);
  const initial = {
    streak: 1,
    longestStreak: 1,
    lastActiveDate: toDateString(),
    completedModules: [],
    failedAttempts: {},
    totalTestsTaken: 0,
    averageScore: 0,
    startDate: toDateString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(ref, initial);
  return initial;
}

/**
 * Update progress (streak, completed modules, etc.)
 */
export async function updateUserProgress(uid, progressData) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.PROGRESS, PROGRESS_DOC_ID);
  await updateDoc(ref, {
    ...progressData,
    updatedAt: new Date().toISOString(),
  });
}

// ============================================
// Module Content (cached AI-generated)
// ============================================

/**
 * Get cached module content (notes, resources, test).
 */
export async function getModuleContent(uid, moduleId) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.MODULE_CONTENT, moduleId);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
}

/**
 * Save module content to cache.
 */
export async function saveModuleContent(uid, moduleId, content) {
  const ref = doc(db, COLLECTIONS.USERS, uid, COLLECTIONS.MODULE_CONTENT, moduleId);
  await setDoc(ref, {
    moduleId,
    ...content,
    generatedAt: new Date().toISOString(),
  }, { merge: true });
}

// ============================================
// Daily Planner
// ============================================

/**
 * Get daily plan for a specific date.
 */
export async function getDailyPlan(uid, dateStr) {
  try {
    const planRef = doc(db, 'users', uid, 'dailyPlans', dateStr);
    const snap = await getDoc(planRef);
    if (!snap.exists()) return null;
    return snap.data();
  } catch (error) {
    console.error('Error fetching daily plan:', error);
    return null;
  }
}

/**
 * Save daily plan for a specific date.
 */
export async function saveDailyPlan(uid, dateStr, planData) {
  try {
    const planRef = doc(db, 'users', uid, 'dailyPlans', dateStr);
    await setDoc(planRef, {
      ...planData,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    console.error('Error saving daily plan:', error);
  }
}
