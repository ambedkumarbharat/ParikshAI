import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import ProgressRing from '../common/ProgressRing';
import ShareModal from '../share/ShareModal';

/**
 * TopBar — main navigation bar for the dashboard.
 * Shows logo, streak, progress, and action icons.
 */
export default function TopBar({ progress, totalModules, streak, roadmap, onModuleSelect }) {
  const { user, userProfile, signOut } = useAuth();
  const navigate = useNavigate();
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const completedCount = progress?.completedModules?.length || 0;
  const progressPercent = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;

  return (
    <>
      <header className="sticky top-0 z-20 glass border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          {/* Left: Logo + streak */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center text-sm font-bold text-white">
                N
              </div>
              <span className="text-sm font-semibold text-text hidden sm:block">NeuraPath</span>
            </div>

            {/* Streak */}
            <div className="flex items-center gap-1.5 bg-surface-2 rounded-lg px-3 py-1.5 cursor-help" title="Daily study streak">
              <span className="text-sm">🔥</span>
              <span className="text-sm font-semibold text-warning">{streak || 0}</span>
              <span className="text-xs text-text-muted hidden sm:inline">day streak</span>
            </div>
          </div>

          {/* Center: Progress + action icons */}
          <div className="flex items-center gap-3">
            <ProgressRing progress={progressPercent} size={36} strokeWidth={3} />
            <div className="hidden sm:block">
              <p className="text-xs text-text-muted">{completedCount}/{totalModules} modules</p>
            </div>

            {/* Share */}
            <button
              onClick={() => setIsShareModalOpen(true)}
              className="w-8 h-8 rounded-lg bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-sm transition-colors cursor-pointer border border-border hover:border-primary/30"
              title="Share Progress"
            >
              🚀
            </button>

            {/* Leaderboard */}
            <button
              onClick={() => navigate('/leaderboard')}
              className="w-8 h-8 rounded-lg bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-sm transition-colors cursor-pointer border border-border hover:border-primary/30"
              title="Leaderboard"
            >
              🏆
            </button>
          </div>

          {/* Right: User */}
          <div className="flex items-center gap-3">
            <span className="text-sm text-text-secondary hidden md:block">
              {user?.displayName?.split(' ')[0] || 'Student'}
            </span>
            <button
              onClick={signOut}
              className="w-8 h-8 rounded-full bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-xs text-text-muted hover:text-text transition-colors cursor-pointer border border-border"
              title="Sign out"
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt="" className="w-full h-full rounded-full object-cover" />
              ) : (
                '👤'
              )}
            </button>
          </div>
        </div>
      </header>

      {isShareModalOpen && (
        <ShareModal 
          progress={progress} 
          profile={userProfile} 
          totalModules={totalModules} 
          onClose={() => setIsShareModalOpen(false)} 
        />
      )}
    </>
  );
}

