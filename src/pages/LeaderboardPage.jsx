import { useAuth } from '../contexts/AuthContext';
import { useLeaderboard } from '../hooks/useLeaderboard';
import { useNavigate } from 'react-router-dom';
import { LEADERBOARD_DOMAINS } from '../utils/constants';

/**
 * LeaderboardPage — Anonymous community leaderboard.
 * Shows weekly top learners filtered by domain.
 * Current user is always pinned at bottom.
 */
export default function LeaderboardPage() {
  const { user, userProfile } = useAuth();
  const navigate = useNavigate();
  const { entries, userEntry, userRank, activeDomain, changeDomain, loading, error } = useLeaderboard(user?.uid);

  /** @param {number} rank - 1-based rank */
  const getRankDisplay = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `#${rank}`;
  };

  /** @param {number} rank */
  const getRowStyle = (rank) => {
    if (rank === 1) return 'bg-yellow-500/10 border-yellow-500/30';
    if (rank === 2) return 'bg-gray-400/10 border-gray-400/30';
    if (rank === 3) return 'bg-amber-600/10 border-amber-600/30';
    return 'bg-surface-2 border-border';
  };

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 glass border-b border-border px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <button
            onClick={() => navigate('/dashboard')}
            className="w-8 h-8 rounded-lg bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-sm text-text-muted hover:text-text transition-colors cursor-pointer"
          >
            ←
          </button>
          <div className="flex-1">
            <h1 className="text-sm font-semibold text-text">🏆 Leaderboard</h1>
            <p className="text-xs text-text-muted">This Week's Top Learners</p>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          {/* Domain filter tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {LEADERBOARD_DOMAINS.map((domain) => (
              <button
                key={domain}
                onClick={() => changeDomain(domain)}
                className={`px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                  activeDomain === domain
                    ? 'gradient-primary text-white shadow-md shadow-primary/20'
                    : 'bg-surface-2 text-text-muted hover:bg-surface-3 hover:text-text border border-border'
                }`}
              >
                {domain}
              </button>
            ))}
          </div>

          {/* Loading skeleton */}
          {loading && (
            <div className="space-y-3 animate-pulse">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4 bg-surface-2 rounded-xl p-4 border border-border">
                  <div className="w-8 h-8 rounded-full skeleton" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-40 skeleton rounded" />
                    <div className="h-3 w-24 skeleton rounded" />
                  </div>
                  <div className="h-4 w-16 skeleton rounded" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 text-center">
              <p className="text-danger text-sm">{error}</p>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && entries.length === 0 && (
            <div className="text-center py-16">
              <p className="text-4xl mb-4">🏆</p>
              <p className="text-text text-lg font-medium">No entries yet</p>
              <p className="text-text-muted text-sm mt-2">
                Complete modules and pass tests to earn points and climb the leaderboard!
              </p>
            </div>
          )}

          {/* Leaderboard entries */}
          {!loading && !error && entries.length > 0 && (
            <div className="space-y-2">
              {entries.map((entry, idx) => {
                const rank = idx + 1;
                const isCurrentUser = entry.uid === user?.uid;

                return (
                  <div
                    key={entry.uid}
                    className={`flex items-center gap-3 rounded-xl p-4 border transition-all animate-fade-in ${
                      isCurrentUser
                        ? 'bg-primary/10 border-primary/30 ring-1 ring-primary/20'
                        : getRowStyle(rank)
                    }`}
                    style={{ animationDelay: `${idx * 0.03}s` }}
                  >
                    {/* Rank */}
                    <div className={`w-10 text-center font-bold shrink-0 ${
                      rank <= 3 ? 'text-xl' : 'text-sm text-text-muted'
                    }`}>
                      {getRankDisplay(rank)}
                    </div>

                    {/* Name + domain */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold truncate ${
                        isCurrentUser ? 'text-primary-light' : 'text-text'
                      }`}>
                        {entry.anonymousId || 'Anonymous Learner'}
                        {isCurrentUser && <span className="text-xs text-text-muted ml-2">(You)</span>}
                      </p>
                      <p className="text-xs text-text-muted">{entry.domain || 'General'}</p>
                    </div>

                    {/* Streak */}
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-xs">🔥</span>
                      <span className="text-xs font-medium text-warning">{entry.streak || 0}</span>
                    </div>

                    {/* Points */}
                    <div className="shrink-0 text-right">
                      <p className={`text-sm font-bold ${rank <= 3 ? 'gradient-text' : 'text-text-secondary'}`}>
                        {entry.weeklyPoints || 0}
                      </p>
                      <p className="text-xs text-text-muted">pts</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pinned current user row (if not in visible list) */}
          {!loading && !error && userEntry && !entries.find((e) => e.uid === user?.uid) && (
            <div className="sticky bottom-4 mt-4">
              <div className="h-px bg-border mb-3" />
              <div className="flex items-center gap-3 rounded-xl p-4 border bg-primary/10 border-primary/30 ring-1 ring-primary/20 backdrop-blur-sm">
                <div className="w-10 text-center text-sm font-bold text-text-muted shrink-0">
                  {userRank ? `#${userRank}` : '—'}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-primary-light truncate">
                    {userEntry.anonymousId || 'Anonymous Learner'}
                    <span className="text-xs text-text-muted ml-2">(You)</span>
                  </p>
                  <p className="text-xs text-text-muted">{userEntry.domain || 'General'}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs">🔥</span>
                  <span className="text-xs font-medium text-warning">{userEntry.streak || 0}</span>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-bold gradient-text">{userEntry.weeklyPoints || 0}</p>
                  <p className="text-xs text-text-muted">pts</p>
                </div>
              </div>
            </div>
          )}

          {/* Info footer */}
          <div className="text-center pt-4">
            <p className="text-xs text-text-muted">
              🔒 All names are anonymous · Resets every Monday · Earn points by completing modules & tests
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
