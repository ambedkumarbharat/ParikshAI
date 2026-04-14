import { useState } from 'react';
import ChatPanel from './ChatPanel';

export default function FloatingChat({ profile, progress, currentModule, totalModules }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Chat panel */}
      {isOpen && (
        <ChatPanel
          profile={profile}
          progress={progress}
          currentModule={currentModule}
          totalModules={totalModules}
          onClose={() => setIsOpen(false)}
        />
      )}

      {/* Floating bubble button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-4 right-4 w-14 h-14 rounded-full flex items-center justify-center text-2xl shadow-lg transition-all z-50 cursor-pointer ${
          isOpen
            ? 'bg-surface-3 text-text-muted rotate-90 scale-90'
            : 'gradient-primary text-white animate-pulse-glow hover:scale-110'
        }`}
        title={isOpen ? 'Close chat' : 'AI Assistant'}
      >
        {isOpen ? '✕' : '💬'}
      </button>
    </>
  );
}
