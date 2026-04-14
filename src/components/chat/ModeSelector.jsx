export default function ModeSelector({ activeMode, onModeChange }) {
  const modes = [
    { id: 'doubt', emoji: '🤔', label: 'Doubt' },
    { id: 'motivation', emoji: '💪', label: 'Motivation' },
    { id: 'extraTest', emoji: '📋', label: 'Extra Test' },
  ];

  return (
    <div className="flex gap-1 bg-surface-2 rounded-lg p-1">
      {modes.map((mode) => (
        <button
          key={mode.id}
          onClick={() => onModeChange(mode.id)}
          className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-all cursor-pointer ${
            activeMode === mode.id
              ? 'bg-primary/20 text-primary-light'
              : 'text-text-muted hover:text-text'
          }`}
        >
          {mode.emoji} {mode.label}
        </button>
      ))}
    </div>
  );
}
