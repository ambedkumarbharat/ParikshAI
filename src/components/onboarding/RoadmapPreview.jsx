import LoadingSpinner from '../common/LoadingSpinner';

export default function RoadmapPreview({ roadmap, onConfirm, onEdit, loading = false }) {
  if (!roadmap) return null;

  const totalModules = roadmap.totalModules || roadmap.phases?.reduce((sum, p) => sum + p.modules.length, 0) || 0;
  const totalPhases = roadmap.phases?.length || 0;

  return (
    <div className="animate-slide-up">
      {/* Summary card */}
      <div className="glass rounded-2xl p-6 mb-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-xl">
            🗺️
          </div>
          <div>
            <h3 className="text-lg font-semibold text-text">{roadmap.title}</h3>
            <p className="text-xs text-text-muted">Your personalized learning roadmap</p>
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <div className="bg-surface-2 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold gradient-text">{totalPhases}</p>
            <p className="text-xs text-text-muted">Phases</p>
          </div>
          <div className="bg-surface-2 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold gradient-text">{totalModules}</p>
            <p className="text-xs text-text-muted">Modules</p>
          </div>
          <div className="bg-surface-2 rounded-xl p-3 text-center">
            <p className="text-2xl font-bold gradient-text">~{roadmap.totalDays}</p>
            <p className="text-xs text-text-muted">Days</p>
          </div>
        </div>

        {/* Phase breakdown */}
        <div className="space-y-3">
          {roadmap.phases?.map((phase, idx) => (
            <div key={phase.id || idx} className="bg-surface-2 rounded-xl p-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm">📂</span>
                <h4 className="text-sm font-medium text-text">{phase.title}</h4>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {phase.modules?.map((mod, mi) => (
                  <span
                    key={mod.id || mi}
                    className={`text-xs px-2 py-1 rounded-lg ${
                      mod.status === 'active'
                        ? 'bg-primary/20 text-primary-light border border-primary/30'
                        : 'bg-surface-3 text-text-muted'
                    }`}
                  >
                    {mod.status === 'active' ? '📖' : '🔒'} {mod.title}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          onClick={onEdit}
          disabled={loading}
          className="flex-1 py-3 rounded-xl border border-border text-text-secondary hover:bg-surface-2 hover:border-primary/30 transition-all text-sm font-medium cursor-pointer disabled:opacity-50"
        >
          ✏️ Let's Adjust
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="flex-1 py-3 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <LoadingSpinner size="sm" />
          ) : (
            <>🚀 Looks Good!</>
          )}
        </button>
      </div>
    </div>
  );
}
