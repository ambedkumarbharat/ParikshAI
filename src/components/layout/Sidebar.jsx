import { useState } from 'react';
import { getStatusEmoji } from '../../utils/helpers';

export default function Sidebar({ roadmap, activeModuleId, onModuleSelect, collapsed, onToggle }) {
  const [expandedPhases, setExpandedPhases] = useState(() => {
    // Auto-expand the phase containing the active module
    if (!roadmap?.phases) return {};
    const map = {};
    roadmap.phases.forEach((phase) => {
      const hasActive = phase.modules.some(
        (m) => m.id === activeModuleId || m.status === 'active'
      );
      map[phase.id] = hasActive;
    });
    return map;
  });

  const togglePhase = (phaseId) => {
    setExpandedPhases((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }));
  };

  if (!roadmap?.phases) return null;

  return (
    <>
      {/* Mobile overlay */}
      {!collapsed && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={onToggle}
        />
      )}

      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 lg:z-10 h-screen bg-surface-1 border-r border-border flex flex-col transition-all duration-300 ${
          collapsed ? '-translate-x-full lg:translate-x-0 lg:w-16' : 'translate-x-0 w-72'
        }`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-border min-h-[52px]">
          {!collapsed && (
            <h2 className="text-sm font-semibold text-text truncate">{roadmap.title}</h2>
          )}
          <button
            onClick={onToggle}
            className="w-7 h-7 rounded-md bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-text-muted hover:text-text transition-colors cursor-pointer text-xs shrink-0"
          >
            {collapsed ? '→' : '←'}
          </button>
        </div>

        {/* Phase tree */}
        <nav className="flex-1 overflow-y-auto py-2">
          {collapsed ? (
            // Collapsed: show phase numbers only
            <div className="flex flex-col items-center gap-2 py-2">
              {roadmap.phases.map((phase, idx) => {
                const allDone = phase.modules.every((m) => m.status === 'completed');
                const hasActive = phase.modules.some((m) => m.status === 'active');
                return (
                  <button
                    key={phase.id}
                    onClick={onToggle}
                    className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-medium cursor-pointer transition-colors ${
                      allDone
                        ? 'bg-success/20 text-success'
                        : hasActive
                        ? 'bg-primary/20 text-primary-light'
                        : 'bg-surface-2 text-text-muted'
                    }`}
                    title={phase.title}
                  >
                    P{idx + 1}
                  </button>
                );
              })}
            </div>
          ) : (
            // Expanded: full phase → module tree
            <div className="space-y-1 px-2">
              {roadmap.phases.map((phase) => {
                const isExpanded = expandedPhases[phase.id];
                const completedInPhase = phase.modules.filter((m) => m.status === 'completed').length;
                const totalInPhase = phase.modules.length;
                const allDone = completedInPhase === totalInPhase;

                return (
                  <div key={phase.id}>
                    {/* Phase header */}
                    <button
                      onClick={() => togglePhase(phase.id)}
                      className="w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-surface-2 transition-colors text-left cursor-pointer group"
                    >
                      <span className={`text-xs transition-transform ${isExpanded ? 'rotate-90' : ''}`}>
                        ▶
                      </span>
                      <span className={`text-xs font-medium flex-1 truncate ${allDone ? 'text-success' : 'text-text-secondary'}`}>
                        {phase.title}
                      </span>
                      <span className="text-xs text-text-muted">
                        {completedInPhase}/{totalInPhase}
                      </span>
                    </button>

                    {/* Modules */}
                    {isExpanded && (
                      <div className="ml-4 space-y-0.5 animate-fade-in">
                        {phase.modules.map((mod) => {
                          const isActive = mod.id === activeModuleId;
                          const isLocked = mod.status === 'locked';

                          return (
                            <button
                              key={mod.id}
                              onClick={() => !isLocked && onModuleSelect(mod.id)}
                              disabled={isLocked}
                              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left text-xs transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-primary/15 border border-primary/30 text-primary-light'
                                  : isLocked
                                  ? 'text-text-muted opacity-50 cursor-not-allowed'
                                  : 'text-text-secondary hover:bg-surface-2 hover:text-text'
                              }`}
                            >
                              <span>{getStatusEmoji(mod.status)}</span>
                              <span className="flex-1 truncate">{mod.title}</span>
                              {mod.testScore !== null && mod.testScore !== undefined && (
                                <span className={`text-xs font-medium ${mod.testScore >= 60 ? 'text-success' : 'text-danger'}`}>
                                  {mod.testScore}%
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </nav>

        {/* Sidebar footer */}
        {!collapsed && (
          <div className="px-4 py-3 border-t border-border">
            <p className="text-xs text-text-muted">
              ~{roadmap.totalDays} days · {roadmap.totalModules || roadmap.phases?.reduce((s, p) => s + p.modules.length, 0)} modules
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
