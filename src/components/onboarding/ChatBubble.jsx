export default function ChatBubble({ role, text, isTyping = false }) {
  const isAI = role === 'ai';

  if (isTyping) {
    return (
      <div className="flex gap-3 items-start animate-fade-in">
        <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-xs font-bold text-white shrink-0">
          N
        </div>
        <div className="glass rounded-2xl rounded-tl-md px-4 py-3 max-w-[80%]">
          <div className="typing-indicator">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex gap-3 items-start animate-fade-in ${isAI ? '' : 'flex-row-reverse'}`}>
      {/* Avatar */}
      {isAI ? (
        <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-xs font-bold text-white shrink-0">
          N
        </div>
      ) : (
        <div className="w-8 h-8 rounded-full bg-surface-3 flex items-center justify-center text-xs shrink-0">
          👤
        </div>
      )}

      {/* Message bubble */}
      <div
        className={`rounded-2xl px-4 py-3 max-w-[80%] leading-relaxed text-sm whitespace-pre-wrap ${
          isAI
            ? 'glass rounded-tl-md text-text'
            : 'bg-primary/20 border border-primary/30 rounded-tr-md text-text'
        }`}
      >
        {text}
      </div>
    </div>
  );
}
