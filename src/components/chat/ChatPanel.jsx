import { useState, useRef, useEffect } from 'react';
import ModeSelector from './ModeSelector';
import ChatBubble from '../onboarding/ChatBubble';
import ChatInput from '../onboarding/ChatInput';
import { solveDoubt, getMotivation, generateTest } from '../../services/gemini';
import LoadingSpinner from '../common/LoadingSpinner';

export default function ChatPanel({ profile, progress, currentModule, totalModules, onClose }) {
  const [mode, setMode] = useState('doubt');
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [extraTestQuestions, setExtraTestQuestions] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Reset messages on mode change
  useEffect(() => {
    setMessages([]);
    setExtraTestQuestions(null);
  }, [mode]);

  const handleSend = async (text, imagePart = null) => {
    if (isTyping) return;

    // Show image icon in chat if image was sent
    const displayMessage = text || (imagePart ? "📷 [Image attached]" : "");
    if (!displayMessage) return;

    setMessages((prev) => [...prev, { role: 'user', text: displayMessage, timestamp: new Date() }]);
    setIsTyping(true);

    try {
      let response;

      if (mode === 'doubt') {
        response = await solveDoubt(text || 'What is in this image?', currentModule?.title || 'General', profile, imagePart);
      } else if (mode === 'motivation') {
        response = await getMotivation(profile, progress, totalModules);
      } else if (mode === 'extraTest') {
        const questions = await generateTest(currentModule?.title || 'General', profile);
        const qList = Array.isArray(questions) ? questions : questions.questions || [];
        setExtraTestQuestions(qList);
        response = `Here are 5 fresh questions on "${currentModule?.title || 'your current topic'}"! 👇\n\n` +
          qList.map((q, i) => {
            const options = q.options.map((o, oi) => `  ${String.fromCharCode(65 + oi)}) ${o}`).join('\n');
            return `**Q${i + 1}.** ${q.question}\n${options}`;
          }).join('\n\n') +
          `\n\n_Answers: ${qList.map((q, i) => `Q${i + 1}: ${String.fromCharCode(65 + q.correctIndex)}`).join(', ')}_`;
      }

      setMessages((prev) => [...prev, { role: 'ai', text: response, timestamp: new Date() }]);
    } catch (err) {
      console.error('Chat error:', err);
      setMessages((prev) => [...prev, {
        role: 'ai',
        text: 'Oops, something went wrong. Please try again in a moment. 🙏',
        timestamp: new Date(),
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const getPlaceholder = () => {
    if (mode === 'doubt') return 'Ask any doubt or attach an image...';
    if (mode === 'motivation') return 'Tell me how you\'re feeling today...';
    return 'Say "Give me questions" to get a fresh quiz...';
  };

  return (
    <div className="fixed bottom-20 right-4 w-[360px] max-w-[calc(100vw-2rem)] h-[500px] max-h-[70vh] glass rounded-2xl border border-border shadow-2xl shadow-black/20 flex flex-col animate-scale-in z-50">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg gradient-primary flex items-center justify-center text-xs font-bold text-white">
            N
          </div>
          <span className="text-sm font-semibold text-text">NeuraPath AI</span>
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-lg hover:bg-surface-2 flex items-center justify-center text-text-muted hover:text-text transition-colors cursor-pointer text-xs"
        >
          ✕
        </button>
      </div>

      {/* Mode selector */}
      <div className="px-3 py-2 border-b border-border">
        <ModeSelector activeMode={mode} onModeChange={setMode} />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3">
        {messages.length === 0 && (
          <div className="text-center text-text-muted text-xs py-8">
            {mode === 'doubt' && '🤔 Ask me anything or upload an image!'}
            {mode === 'motivation' && '💪 Tell me how you\'re feeling, I\'ll boost you up!'}
            {mode === 'extraTest' && '📋 Ask me for extra practice questions!'}
          </div>
        )}
        {messages.map((msg, i) => (
          <ChatBubble key={i} role={msg.role} text={msg.text} />
        ))}
        {isTyping && <ChatBubble role="ai" text="" isTyping />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="px-3 py-2 border-t border-border">
        <ChatInput
          onSend={handleSend}
          disabled={isTyping}
          placeholder={getPlaceholder()}
          supportImage={mode === 'doubt'}
        />
      </div>
    </div>
  );
}
