/**
 * Format a date to YYYY-MM-DD string.
 */
export function toDateString(date = new Date()) {
  return date.toISOString().split('T')[0];
}

/**
 * Calculate streak status based on lastActiveDate.
 * Returns: { currentStreak, streakBroken, isNewDay }
 */
export function calculateStreakStatus(lastActiveDate, currentStreak) {
  const today = toDateString();
  const yesterday = toDateString(new Date(Date.now() - 86400000));

  if (lastActiveDate === today) {
    return { currentStreak, streakBroken: false, isNewDay: false };
  }

  if (lastActiveDate === yesterday) {
    return { currentStreak: currentStreak + 1, streakBroken: false, isNewDay: true };
  }

  // Streak is broken
  return { currentStreak: 1, streakBroken: true, isNewDay: true };
}

/**
 * Calculate overall progress percentage.
 */
export function calculateProgress(completedModules, totalModules) {
  if (totalModules === 0) return 0;
  return Math.round((completedModules / totalModules) * 100);
}

/**
 * Get module status emoji.
 */
export function getStatusEmoji(status) {
  const map = {
    locked: '🔒',
    active: '📖',
    completed: '✅',
    failed: '❌',
  };
  return map[status] || '📖';
}

/**
 * Get the next module after the given one, across phases.
 * Returns { phaseIndex, moduleIndex } or null if last module.
 */
export function getNextModule(phases, currentModuleId) {
  for (let pi = 0; pi < phases.length; pi++) {
    const modules = phases[pi].modules;
    for (let mi = 0; mi < modules.length; mi++) {
      if (modules[mi].id === currentModuleId) {
        // Try next module in same phase
        if (mi + 1 < modules.length) {
          return { phaseIndex: pi, moduleIndex: mi + 1 };
        }
        // Try first module of next phase
        if (pi + 1 < phases.length && phases[pi + 1].modules.length > 0) {
          return { phaseIndex: pi + 1, moduleIndex: 0 };
        }
        // Last module
        return null;
      }
    }
  }
  return null;
}

/**
 * Find a module by ID across all phases.
 */
export function findModuleById(phases, moduleId) {
  for (const phase of phases) {
    for (const mod of phase.modules) {
      if (mod.id === moduleId) {
        return { module: mod, phase };
      }
    }
  }
  return null;
}

/**
 * Days elapsed since a given date string (YYYY-MM-DD).
 */
export function daysSince(dateString) {
  const start = new Date(dateString);
  const now = new Date();
  return Math.floor((now - start) / 86400000);
}
