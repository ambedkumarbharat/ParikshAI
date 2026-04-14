import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getUserRoadmap, getUserProgress, updateUserProgress, updateModuleInRoadmap } from '../services/firestore';
import { calculateStreakStatus, findModuleById, getNextModule, toDateString, calculateProgress } from '../utils/helpers';
import { MODULE_STATUS, TEST_PASS_THRESHOLD } from '../utils/constants';
import { updateLeaderboardEntry, calculateTestPoints, calculateStreakPoints } from '../services/leaderboard';

import TopBar from '../components/layout/TopBar';
import Sidebar from '../components/layout/Sidebar';
import ModuleTabs from '../components/dashboard/ModuleTabs';
import NotesTab from '../components/dashboard/NotesTab';
import ResourcesTab from '../components/dashboard/ResourcesTab';
import TestTab from '../components/dashboard/TestTab';
import StreakBanner from '../components/dashboard/StreakBanner';
import FloatingChat from '../components/chat/FloatingChat';
import LoadingSpinner from '../components/common/LoadingSpinner';
import DailyPlanner from '../components/dashboard/DailyPlanner';

export default function DashboardPage() {
  const { moduleId: urlModuleId } = useParams();
  const navigate = useNavigate();
  const { user, userProfile } = useAuth();

  // Data state
  const [roadmap, setRoadmap] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  // UI state
  const [activeModuleId, setActiveModuleId] = useState(null);
  const [activeTab, setActiveTab] = useState('notes');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [streakBroken, setStreakBroken] = useState(false);
  const [showStreakBanner, setShowStreakBanner] = useState(false);

  // ---- Load roadmap & progress on mount ----
  useEffect(() => {
    if (!user) return;
    loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [rm, prog] = await Promise.all([
        getUserRoadmap(user.uid),
        getUserProgress(user.uid),
      ]);

      setRoadmap(rm);
      setProgress(prog);

      // Determine active module
      if (urlModuleId && rm) {
        setActiveModuleId(urlModuleId);
      } else if (rm?.phases) {
        // Find first active module
        for (const phase of rm.phases) {
          const active = phase.modules.find((m) => m.status === MODULE_STATUS.ACTIVE);
          if (active) {
            setActiveModuleId(active.id);
            break;
          }
        }
      }

      // Check streak
      if (prog) {
        const streakResult = calculateStreakStatus(prog.lastActiveDate, prog.streak);
        if (streakResult.streakBroken) {
          setStreakBroken(true);
          setShowStreakBanner(true);
        }
        if (streakResult.isNewDay) {
          // Update streak in Firestore
          const newStreak = streakResult.currentStreak;
          const newLongest = Math.max(newStreak, prog.longestStreak || 0);
          await updateUserProgress(user.uid, {
            streak: newStreak,
            longestStreak: newLongest,
            lastActiveDate: toDateString(),
          });
          setProgress((prev) => ({
            ...prev,
            streak: newStreak,
            longestStreak: newLongest,
            lastActiveDate: toDateString(),
          }));
        }
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  // ---- Module selection ----
  const handleModuleSelect = useCallback((modId) => {
    setActiveModuleId(modId);
    setActiveTab('notes');
    navigate(`/dashboard/${modId}`, { replace: true });
    // Collapse sidebar on mobile after selection
    if (window.innerWidth < 1024) {
      setSidebarCollapsed(true);
    }
  }, [navigate]);

  // ---- Test completion ----
  const handleTestComplete = useCallback(async (score) => {
    if (!roadmap || !activeModuleId || !user) return;

    const passed = score >= TEST_PASS_THRESHOLD;

    // Deep clone roadmap for update
    const updatedRoadmap = JSON.parse(JSON.stringify(roadmap));
    let moduleFound = false;

    for (const phase of updatedRoadmap.phases) {
      for (const mod of phase.modules) {
        if (mod.id === activeModuleId) {
          mod.testScore = score;
          if (passed) {
            mod.status = MODULE_STATUS.COMPLETED;
          }
          moduleFound = true;
          break;
        }
      }
      if (moduleFound) break;
    }

    // Unlock next module if passed
    if (passed) {
      const next = getNextModule(updatedRoadmap.phases, activeModuleId);
      if (next) {
        updatedRoadmap.phases[next.phaseIndex].modules[next.moduleIndex].status = MODULE_STATUS.ACTIVE;
      }
    }

    // Update roadmap in Firestore
    await updateModuleInRoadmap(user.uid, updatedRoadmap);
    setRoadmap(updatedRoadmap);

    // Update progress
    const newProgress = { ...progress };
    newProgress.totalTestsTaken = (newProgress.totalTestsTaken || 0) + 1;

    if (passed && !newProgress.completedModules?.includes(activeModuleId)) {
      newProgress.completedModules = [...(newProgress.completedModules || []), activeModuleId];
    }

    if (!passed) {
      newProgress.failedAttempts = { ...(newProgress.failedAttempts || {}) };
      newProgress.failedAttempts[activeModuleId] = (newProgress.failedAttempts[activeModuleId] || 0) + 1;
    }

    // Recalculate average score
    const totalTests = newProgress.totalTestsTaken;
    const prevAvg = progress.averageScore || 0;
    newProgress.averageScore = Math.round(((prevAvg * (totalTests - 1)) + score) / totalTests);

    // Update last active
    newProgress.lastActiveDate = toDateString();

    await updateUserProgress(user.uid, newProgress);
    setProgress(newProgress);

    // Update leaderboard
    try {
      const isFirstAttempt = !(progress.failedAttempts?.[activeModuleId]);
      const testPts = calculateTestPoints(score, isFirstAttempt);
      const streakPts = calculateStreakPoints(newProgress.streak);
      const completedCount = newProgress.completedModules?.length || 0;
      const progressPct = calculateProgress(completedCount, totalModules);

      await updateLeaderboardEntry(user.uid, {
        anonymousId: userProfile?.anonymousId || 'Anonymous Learner',
        streak: newProgress.streak,
        completedModules: completedCount,
        progressPercent: progressPct,
        domain: userProfile?.domain || 'General',
        pointsToAdd: testPts + streakPts,
      });
    } catch (lbErr) {
      console.warn('Leaderboard update failed:', lbErr);
    }

    // Auto-navigate to next module if passed
    if (passed) {
      const next = getNextModule(updatedRoadmap.phases, activeModuleId);
      if (next) {
        const nextMod = updatedRoadmap.phases[next.phaseIndex].modules[next.moduleIndex];
        setTimeout(() => handleModuleSelect(nextMod.id), 2000);
      }
    }
  }, [roadmap, activeModuleId, user, progress, handleModuleSelect]);

  // ---- Get current module data ----
  const currentModuleData = activeModuleId && roadmap
    ? findModuleById(roadmap.phases, activeModuleId)
    : null;

  const totalModules = roadmap?.totalModules || roadmap?.phases?.reduce((s, p) => s + p.modules.length, 0) || 0;

  // ---- Loading state ----
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <LoadingSpinner size="lg" text="Loading your dashboard..." />
      </div>
    );
  }

  if (!roadmap) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="text-center">
          <p className="text-2xl mb-4">📭</p>
          <p className="text-text-muted">No roadmap found. Please complete onboarding first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Top bar */}
      <TopBar
        progress={progress}
        totalModules={totalModules}
        streak={progress?.streak || 0}
        roadmap={roadmap}
        onModuleSelect={handleModuleSelect}
      />

      <div className="flex flex-1">
        {/* Sidebar */}
        <Sidebar
          roadmap={roadmap}
          activeModuleId={activeModuleId}
          onModuleSelect={handleModuleSelect}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        {/* Main content area */}
        <main className={`flex-1 min-w-0 transition-all duration-300 ${sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-0'}`}>
          <div className="max-w-3xl mx-auto px-4 py-6 space-y-4">
            {/* Streak banner */}
            {showStreakBanner && (
              <StreakBanner
                streak={progress?.streak}
                longestStreak={progress?.longestStreak}
                streakBroken={streakBroken}
                onDismiss={() => setShowStreakBanner(false)}
              />
            )}

            {/* Active module header */}
            {currentModuleData && (
              <div className="animate-fade-in mb-4">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs text-text-muted">{currentModuleData.phase.title}</span>
                </div>
                <h2 className="text-xl font-bold text-text mb-1">
                  {currentModuleData.module.title}
                </h2>
                <div className="flex items-center gap-3 text-xs text-text-muted">
                  <span>📅 ~{currentModuleData.module.estimatedDays} days</span>
                  {currentModuleData.module.testScore !== null && currentModuleData.module.testScore !== undefined && (
                    <span className={currentModuleData.module.testScore >= 60 ? 'text-success' : 'text-danger'}>
                      🧪 Last score: {currentModuleData.module.testScore}%
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Module tabs */}
            {currentModuleData && (
              <>
                <DailyPlanner 
                  module={currentModuleData.module} 
                  profile={userProfile} 
                  uid={user.uid} 
                />
                <ModuleTabs activeTab={activeTab} onTabChange={setActiveTab} />

                <div className="min-h-[300px]">
                  {activeTab === 'notes' && (
                    <NotesTab
                      module={currentModuleData.module}
                      profile={userProfile}
                      uid={user.uid}
                      onSwitchToTest={() => setActiveTab('test')}
                    />
                  )}
                  {activeTab === 'resources' && (
                    <ResourcesTab
                      module={currentModuleData.module}
                      profile={userProfile}
                      uid={user.uid}
                    />
                  )}
                  {activeTab === 'test' && (
                    <TestTab
                      module={currentModuleData.module}
                      profile={userProfile}
                      uid={user.uid}
                      onTestComplete={handleTestComplete}
                    />
                  )}
                </div>
              </>
            )}

            {/* No active module */}
            {!currentModuleData && (
              <div className="text-center py-16">
                <p className="text-4xl mb-4">🎉</p>
                <p className="text-text text-lg font-medium">All modules completed!</p>
                <p className="text-text-muted text-sm mt-2">
                  You've finished your entire roadmap. Amazing work! 🏆
                </p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Floating chat */}
      <FloatingChat
        profile={userProfile}
        progress={progress}
        currentModule={currentModuleData?.module}
        totalModules={totalModules}
      />
    </div>
  );
}
