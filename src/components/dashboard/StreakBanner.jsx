export default function StreakBanner({ streak, longestStreak, streakBroken, onDismiss }) {
  if (!streakBroken) return null;

  return (
    <div className="bg-warning/10 border border-warning/30 rounded-2xl p-4 mb-4 animate-slide-up">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">💪</span>
          <div>
            <p className="text-sm font-medium text-warning">
              Kal miss hua — koi baat nahi!
            </p>
            <p className="text-xs text-text-muted mt-1">
              Missing one day doesn't erase your progress. Your longest streak was{' '}
              <span className="text-warning font-medium">{longestStreak} days 🔥</span>.
              Start with just 1 module today — 15 minutes is enough!
            </p>
          </div>
        </div>
        <button
          onClick={onDismiss}
          className="text-text-muted hover:text-text text-xs cursor-pointer shrink-0 ml-2"
        >
          ✕
        </button>
      </div>
    </div>
  );
}
