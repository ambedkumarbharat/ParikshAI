export default function ModuleTabs({ activeTab, onTabChange }) {
  const tabs = [
    { id: 'notes', label: '📝 Notes', description: 'Study Material' },
    { id: 'resources', label: '🔗 Resources', description: 'Links & Videos' },
    { id: 'test', label: '🧪 Test', description: 'Quiz & Unlock' },
  ];

  return (
    <div className="flex gap-1 bg-surface-1 rounded-xl p-1 border border-border">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-medium transition-all cursor-pointer ${
            activeTab === tab.id
              ? 'gradient-primary text-white shadow-md shadow-primary/20'
              : 'text-text-muted hover:text-text hover:bg-surface-2'
          }`}
        >
          <span className="block">{tab.label}</span>
          <span className={`block text-xs mt-0.5 ${activeTab === tab.id ? 'text-white/70' : 'text-text-muted'}`}>
            {tab.description}
          </span>
        </button>
      ))}
    </div>
  );
}
