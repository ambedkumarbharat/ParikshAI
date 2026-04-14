import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { startOnboardingChat, sendOnboardingMessage, generateRoadmap } from '../services/gemini';
import { saveUserProfile, saveUserRoadmap, initializeProgress } from '../services/firestore';
import { generateAnonymousId } from '../utils/anonymousId';
import ChatBubble from '../components/onboarding/ChatBubble';
import ChatInput from '../components/onboarding/ChatInput';
import RoadmapPreview from '../components/onboarding/RoadmapPreview';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { Navigate } from 'react-router-dom';

// Regex to detect the onboarding-complete JSON block from AI
const JSON_BLOCK_REGEX = /```json\s*([\s\S]*?)\s*```/;

export default function OnboardingPage() {
  const { user, loading: authLoading, isOnboarded, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);
  const chatSessionRef = useRef(null);

  // ---- State ----
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [exchangeCount, setExchangeCount] = useState(0);
  const [error, setError] = useState(null);

  // Onboarding result
  const [collectedData, setCollectedData] = useState(null);

  // Roadmap state
  const [roadmap, setRoadmap] = useState(null);
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [savingRoadmap, setSavingRoadmap] = useState(false);

  // Which phase we're in
  const [phase, setPhase] = useState('chatting'); // 'chatting' | 'collected' | 'roadmapReady'

  // ---- Auto-scroll ----
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  // ---- Initialize chat session on mount ----
  useEffect(() => {
    if (!user || chatSessionRef.current) return;

    const initChat = async () => {
      try {
        const session = startOnboardingChat();
        chatSessionRef.current = session;

        // Send initial empty message to get AI's greeting
        setIsTyping(true);
        const greeting = await sendOnboardingMessage(session, 'Hi');
        setMessages([
          { role: 'ai', text: greeting, timestamp: new Date() },
        ]);
        setIsTyping(false);
      } catch (err) {
        console.error('Failed to start onboarding chat:', err);
        setError('Could not connect to AI. Please check your Gemini API key and try again.');
        setIsTyping(false);
      }
    };

    initChat();
  }, [user]);

  // ---- Handle user sending a message ----
  const handleSendMessage = async (text) => {
    if (!chatSessionRef.current || isTyping) return;

    // Add user message
    const userMsg = { role: 'user', text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setError(null);
    setIsTyping(true);

    try {
      const aiResponse = await sendOnboardingMessage(chatSessionRef.current, text);
      const newExchangeCount = exchangeCount + 1;
      setExchangeCount(newExchangeCount);

      // Check if AI returned the completion JSON
      const jsonMatch = aiResponse.match(JSON_BLOCK_REGEX);
      if (jsonMatch) {
        try {
          const parsed = JSON.parse(jsonMatch[1]);
          if (parsed.onboardingComplete) {
            // Extract the conversational text (before the JSON block)
            const conversationalText = aiResponse.replace(JSON_BLOCK_REGEX, '').trim();
            if (conversationalText) {
              setMessages((prev) => [...prev, { role: 'ai', text: conversationalText, timestamp: new Date() }]);
            }

            setCollectedData(parsed.collectedData);
            setPhase('collected');
            setIsTyping(false);

            // Auto-generate roadmap
            handleGenerateRoadmap(parsed.collectedData);
            return;
          }
        } catch (parseErr) {
          console.warn('JSON parse failed, continuing conversation:', parseErr);
        }
      }

      // Normal AI message
      setMessages((prev) => [...prev, { role: 'ai', text: aiResponse, timestamp: new Date() }]);
      setIsTyping(false);
    } catch (err) {
      console.error('Chat error:', err);
      setError('AI is temporarily unavailable. Click to retry.');
      setIsTyping(false);
    }
  };

  // ---- Generate roadmap from collected data ----
  const handleGenerateRoadmap = async (profileData) => {
    const data = profileData || collectedData;
    if (!data) return;

    setRoadmapLoading(true);
    setError(null);

    try {
      const generatedRoadmap = await generateRoadmap(data);
      setRoadmap(generatedRoadmap);
      setPhase('roadmapReady');
    } catch (err) {
      console.error('Roadmap generation failed:', err);
      setError('Failed to generate roadmap. Please try again.');
    } finally {
      setRoadmapLoading(false);
    }
  };

  // ---- Confirm and save roadmap ----
  const handleConfirmRoadmap = async () => {
    if (!user || !collectedData || !roadmap) return;

    setSavingRoadmap(true);
    setError(null);

    try {
      // Save profile
      await saveUserProfile(user.uid, {
        name: user.displayName || 'Student',
        email: user.email,
        photoURL: user.photoURL,
        ...collectedData,
        anonymousId: generateAnonymousId(),
        studyTime: collectedData.studyTime || '09:00',
        notificationsEnabled: true,
        onboardingComplete: true,
        createdAt: new Date().toISOString(),
      });

      // Save roadmap
      await saveUserRoadmap(user.uid, roadmap);

      // Initialize progress
      await initializeProgress(user.uid);

      // Refresh auth context
      await refreshProfile();

      // Navigate to dashboard
      navigate('/dashboard', { replace: true });
    } catch (err) {
      console.error('Save failed:', err);
      setError('Failed to save your roadmap. Please try again.');
      setSavingRoadmap(false);
    }
  };

  // ---- Edit: go back to conversation ----
  const handleEditRoadmap = () => {
    setPhase('chatting');
    setRoadmap(null);
    setCollectedData(null);

    // Add a message prompting the user to share what to change
    setMessages((prev) => [
      ...prev,
      {
        role: 'ai',
        text: 'No worries! Tell me what you\'d like to change about the roadmap, and I\'ll adjust it. 😊',
        timestamp: new Date(),
      },
    ]);
  };

  // ---- Auth guards ----
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (!user) return <Navigate to="/" replace />;
  if (isOnboarded) return <Navigate to="/dashboard" replace />;

  // ---- Render ----
  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-20 glass border-b border-border px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center text-sm font-bold text-white">
            N
          </div>
          <div>
            <h1 className="text-sm font-semibold text-text">NeuraPath Onboarding</h1>
            <p className="text-xs text-text-muted">
              {phase === 'chatting' && `Let's build your personalized roadmap`}
              {phase === 'collected' && 'Generating your roadmap...'}
              {phase === 'roadmapReady' && 'Review your roadmap'}
            </p>
          </div>
          {phase === 'chatting' && (
            <div className="ml-auto flex items-center gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => (
                <div
                  key={i}
                  className={`w-1.5 h-1.5 rounded-full transition-colors ${
                    i < Math.min(exchangeCount, 7)
                      ? 'bg-primary'
                      : 'bg-surface-3'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Chat area */}
      <main className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.map((msg, i) => (
            <ChatBubble key={i} role={msg.role} text={msg.text} />
          ))}

          {isTyping && <ChatBubble role="ai" text="" isTyping />}

          {/* Roadmap loading */}
          {phase === 'collected' && roadmapLoading && (
            <div className="flex flex-col items-center gap-3 py-8 animate-fade-in">
              <LoadingSpinner size="lg" text="Building your personalized roadmap..." />
            </div>
          )}

          {/* Roadmap preview */}
          {phase === 'roadmapReady' && roadmap && (
            <RoadmapPreview
              roadmap={roadmap}
              onConfirm={handleConfirmRoadmap}
              onEdit={handleEditRoadmap}
              loading={savingRoadmap}
            />
          )}

          {/* Error */}
          {error && (
            <div className="bg-danger/10 border border-danger/30 rounded-xl px-4 py-3 animate-fade-in">
              <p className="text-danger text-sm">{error}</p>
              {phase === 'collected' && (
                <button
                  onClick={() => handleGenerateRoadmap()}
                  className="mt-2 text-xs text-primary-light hover:underline cursor-pointer"
                >
                  🔄 Retry roadmap generation
                </button>
              )}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input area (only during chatting phase) */}
      {phase === 'chatting' && (
        <footer className="sticky bottom-0 glass border-t border-border px-4 py-3">
          <div className="max-w-2xl mx-auto">
            <ChatInput
              onSend={handleSendMessage}
              disabled={isTyping}
              placeholder={
                messages.length === 0
                  ? 'Say hi to get started...'
                  : 'Type your reply...'
              }
            />
          </div>
        </footer>
      )}
    </div>
  );
}
