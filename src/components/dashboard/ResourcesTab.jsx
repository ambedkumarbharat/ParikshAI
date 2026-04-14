import { useState, useEffect } from 'react';
import { generateResources } from '../../services/gemini';
import { getModuleContent, saveModuleContent } from '../../services/firestore';

const VideoPlayer = ({ videoId, title, channel }) => (
  <div className="flex flex-col gap-2 w-full animate-fade-in">
    <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0 }} className="w-full">
      <iframe
        src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&showinfo=0`}
        title={title}
        allowFullScreen
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          borderRadius: '12px',
          border: 'none',
        }}
      />
    </div>
    <div className="flex flex-col">
      <p className="text-sm font-semibold text-text truncate">{title}</p>
      <p className="text-xs text-text-muted truncate">📺 {channel}</p>
    </div>
  </div>
);

export default function ResourcesTab({ module, profile, uid }) {
  const [resources, setResources] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // State for in-app reader
  const [activeReader, setActiveReader] = useState(null); // { url, title }

  useEffect(() => {
    if (!module || !uid) return;
    loadResources();
  }, [module?.id]);

  const loadResources = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check cache first
      const cached = await getModuleContent(uid, module.id);
      // We are looking for an object with video, article, practice
      if (cached?.resources && typeof cached.resources === 'object' && !Array.isArray(cached.resources) && cached.resources.video) {
        setResources(cached.resources);
        setLoading(false);
        return;
      }

      // Generate with Gemini
      const generated = await generateResources(module.title, profile);
      setResources(generated);

      // Cache to Firestore
      if (generated && generated.video) {
        await saveModuleContent(uid, module.id, { resources: generated });
      }
    } catch (err) {
      console.error('Resource generation failed:', err);
      setError('Failed to generate resource suggestions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6 py-2">
        <div className="h-6 w-48 bg-surface-3 rounded-md mb-4"></div>
        {/* Video Skeleton */}
        <div className="space-y-2">
          <div className="w-full aspect-video bg-surface-3 rounded-xl"></div>
          <div className="h-4 w-3/4 bg-surface-3 rounded"></div>
        </div>
        {/* Cards Skeleton */}
        {[1, 2].map((i) => (
          <div key={i} className="glass rounded-xl p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-surface-3 shrink-0"></div>
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/2 bg-surface-3 rounded"></div>
              <div className="h-3 w-1/3 bg-surface-3 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <p className="text-danger mb-4">{error}</p>
        <button
          onClick={loadResources}
          className="px-4 py-2 rounded-lg bg-primary/20 text-primary-light text-sm font-medium hover:bg-primary/30 transition-colors cursor-pointer"
        >
          🔄 Retry
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6 relative">
      {/* Title */}
      <div className="flex items-center gap-3 px-1">
        <span className="text-2xl">📚</span>
        <div>
          <h3 className="text-sm font-semibold text-text">Curated Learning Materials</h3>
          <p className="text-xs text-text-muted">Top free recommendations based on your {profile.domain} goal</p>
        </div>
      </div>

      <div className="space-y-5">
        {/* 1. VIDEO (In-app player) */}
        {resources?.video && (
          <div className="glass rounded-xl p-4 border border-border">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-danger/10 text-danger flex items-center justify-center text-xs">▶️</span>
              <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Video Lesson</span>
              <span style={{
                background: 'rgba(111,247,192,0.15)',
                color: '#6ff7c0',
                padding: '2px 6px',
                borderRadius: '4px',
                fontSize: '10px',
                marginLeft: 'auto'
              }}>FREE</span>
            </div>
            <VideoPlayer 
              videoId={resources.video.videoId} 
              title={resources.video.title} 
              channel={resources.video.channel} 
            />
          </div>
        )}

        {/* 2. ARTICLE */}
        {resources?.article && (
          <div 
            className="flex items-center gap-4 glass hover:bg-surface-2 border border-transparent hover:border-primary/30 rounded-xl p-4 transition-all group block cursor-pointer"
            onClick={() => setActiveReader({ url: resources.article.url, title: resources.article.title })}
          >
            <div className="w-10 h-10 rounded-lg bg-info/10 text-info flex items-center justify-center text-lg shrink-0">
              📄
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-text truncate group-hover:text-primary-light transition-colors">
                  {resources.article.title}
                </span>
                <span style={{
                  background: 'rgba(111,247,192,0.15)',
                  color: '#6ff7c0',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '10px'
                }}>FREE</span>
              </div>
              <p className="text-xs text-text-muted truncate">
                From: {resources.article.source}
              </p>
            </div>
            <span className="text-text-muted group-hover:text-primary-light transition-colors">
              Read →
            </span>
          </div>
        )}

        {/* 3. PRACTICE */}
        {resources?.practice && (
          <div 
            className="flex items-center gap-4 glass hover:bg-surface-2 border border-transparent hover:border-primary/30 rounded-xl p-4 transition-all group block cursor-pointer"
            onClick={() => setActiveReader({ url: resources.practice.url, title: resources.practice.title })}
          >
            <div className="w-10 h-10 rounded-lg bg-warning/10 text-warning flex items-center justify-center text-lg shrink-0">
              🛠️
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-text truncate group-hover:text-primary-light transition-colors">
                  {resources.practice.title}
                </span>
                <span style={{
                  background: 'rgba(111,247,192,0.15)',
                  color: '#6ff7c0',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  fontSize: '10px'
                }}>FREE</span>
              </div>
              <p className="text-xs text-text-muted truncate">
                From: {resources.practice.source}
              </p>
            </div>
            <span className="text-text-muted group-hover:text-primary-light transition-colors">
              Practice →
            </span>
          </div>
        )}
      </div>

      {/* In-App Reader Panel */}
      {activeReader && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-fade-in" style={{ backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(4px)' }}>
          <div className="bg-surface-1 w-full max-w-5xl h-[90vh] rounded-2xl flex flex-col border border-border shadow-2xl animate-scale-in overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface-2">
              <div className="flex items-center gap-2 overflow-hidden">
                <span className="text-lg">🌐</span>
                <span className="text-sm font-semibold text-text truncate">{activeReader.title}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a 
                  href={activeReader.url} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="px-3 py-1.5 rounded-lg bg-surface-3 hover:bg-surface-2 text-xs font-medium text-text transition-colors"
                >
                  Open in Browser ↗
                </a>
                <button 
                  onClick={() => setActiveReader(null)}
                  className="w-8 h-8 rounded-lg bg-danger/10 hover:bg-danger/20 text-danger flex items-center justify-center transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="flex-1 bg-white relative">
              <iframe
                src={activeReader.url}
                className="w-full h-full border-none"
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
                title="In-App Reader"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
