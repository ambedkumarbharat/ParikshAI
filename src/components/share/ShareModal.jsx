import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';

export default function ShareModal({ progress, profile, totalModules, onClose }) {
  const cardRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  const completedCount = progress?.completedModules?.length || 0;
  const progressPct = totalModules > 0 ? Math.round((completedCount / totalModules) * 100) : 0;
  const streak = progress?.streak || 0;
  const anonymousId = profile?.anonymousId || 'Anonymous Learner';
  const domain = profile?.domain || 'General Studies';
  const testPoints = progress?.averageScore || 0; // rough proxy for card pts 

  const handleDownloadImage = async () => {
    if (!cardRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#1E1E2E',
      });
      const imgData = canvas.toDataURL('image/png');
      
      const link = document.createElement('a');
      link.download = `NeuraPath_${anonymousId.replace(/\s+/g, '_')}_Stats.png`;
      link.href = imgData;
      link.click();
    } catch (err) {
      console.error('Failed to generate sharing image:', err);
      alert('Could not generate image. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShareTwitter = () => {
    const text = `I'm on a ${streak}-day learning streak on NeuraPath studying ${domain}! 🔥 Join the leaderboard!`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-surface-1 w-full max-w-md rounded-3xl border border-border overflow-hidden shadow-2xl animate-scale-in flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-surface-2/50">
          <h2 className="text-base font-bold text-text flex items-center gap-2">
            <span>✨</span> Share Your Progress
          </h2>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-surface-3 hover:bg-surface-4 text-text-muted flex items-center justify-center transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Card Preview Container */}
        <div className="p-6 bg-[#161622] flex justify-center border-b border-border relative overflow-hidden">
          {/* Decorative background blur */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-primary/20 rounded-full blur-[80px] pointer-events-none"></div>
          
          {/* The actual card to be captured */}
          <div 
            ref={cardRef} 
            className="w-full max-w-[320px] aspect-[4/5] rounded-2xl p-6 flex flex-col relative overflow-hidden border border-white/10 shadow-xl"
            style={{ 
              background: 'linear-gradient(145deg, #202030 0%, #151520 100%)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)'
            }}
          >
            {/* Top row */}
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-2">
                <span className="text-xl">🧠</span>
                <span className="text-sm font-bold text-white tracking-widest uppercase opacity-90">NeuraPath</span>
              </div>
              <div className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold text-white uppercase tracking-wider backdrop-blur-md">
                {domain}
              </div>
            </div>

            {/* User identity */}
            <div className="mb-6">
              <p className="text-2xl font-bold text-white mb-1" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>{anonymousId}</p>
              <div className="flex items-center gap-2 text-primary-light text-xs font-semibold">
                <span>Domain Mastery Scholar</span>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-3 mb-auto">
              <div className="bg-white/5 border border-white/5 rounded-xl p-3 backdrop-blur-sm">
                <p className="text-[10px] text-white/50 uppercase tracking-widest mb-1 font-semibold">Streak</p>
                <p className="text-xl font-bold text-warning flex items-center gap-1">
                  <span>🔥</span> {streak} <span className="text-xs text-white/50 mt-1">days</span>
                </p>
              </div>
              <div className="bg-white/5 border border-white/5 rounded-xl p-3 backdrop-blur-sm">
                <p className="text-[10px] text-white/50 uppercase tracking-widest mb-1 font-semibold">Progress</p>
                <p className="text-xl font-bold text-success flex items-center gap-1">
                  <span>📊</span> {progressPct}%
                </p>
              </div>
              <div className="bg-white/5 border border-white/5 rounded-xl p-3 backdrop-blur-sm col-span-2">
                <p className="text-[10px] text-white/50 uppercase tracking-widest mb-1 font-semibold">Modules Conquered</p>
                <p className="text-xl font-bold text-info flex items-center gap-2">
                  <span>🎓</span> {completedCount} <span className="text-sm text-white/50 mt-1">/ {totalModules}</span>
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
              <p className="text-[10px] text-white/40">neurapath.ai</p>
              <p className="text-[10px] text-white/60 font-medium">Join the leaderboard</p>
            </div>

            {/* Decorative glares */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-primary/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 bg-surface-1 flex flex-col gap-3">
          <button 
            onClick={handleDownloadImage}
            disabled={downloading}
            className="w-full py-3.5 rounded-xl gradient-primary text-white font-semibold flex justify-center items-center gap-2 hover:shadow-lg hover:shadow-primary/25 transition-all cursor-pointer"
          >
            {downloading ? (
              <span className="animate-pulse">Generating Image...</span>
            ) : (
              <><span>🖼️</span> Download as Image</>
            )}
          </button>
          
          <button 
            onClick={handleShareTwitter}
            className="w-full py-3.5 rounded-xl bg-[#1DA1F2]/10 border border-[#1DA1F2]/20 text-[#1DA1F2] font-semibold flex justify-center items-center gap-2 hover:bg-[#1DA1F2]/20 transition-colors cursor-pointer"
          >
            <span>🐦</span> Share on Twitter (X)
          </button>
        </div>
      </div>
    </div>
  );
}
