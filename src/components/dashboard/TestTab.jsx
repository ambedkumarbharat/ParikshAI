import { useState, useEffect } from 'react';
import { generateTest } from '../../services/gemini';
import { getModuleContent, saveModuleContent } from '../../services/firestore';
import LoadingSpinner from '../common/LoadingSpinner';
import { TEST_PASS_THRESHOLD } from '../../utils/constants';

export default function TestTab({ module, profile, uid, onTestComplete }) {
  const [questions, setQuestions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Quiz state
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(null);

  useEffect(() => {
    if (!module || !uid) return;
    loadTest();
  }, [module?.id]);

  const loadTest = async () => {
    setLoading(true);
    setError(null);
    setSubmitted(false);
    setSelectedAnswers({});
    setScore(null);

    try {
      // Always generate fresh test (no caching for tests)
      const generated = await generateTest(module.title, profile);
      const qs = Array.isArray(generated) ? generated : generated.questions || [];
      setQuestions(qs);
    } catch (err) {
      console.error('Test generation failed:', err);
      setError('Failed to generate test. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (questionId, optionIndex) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmit = () => {
    if (!questions) return;

    let correct = 0;
    questions.forEach((q) => {
      if (selectedAnswers[q.id] === q.correctIndex) {
        correct++;
      }
    });

    const pct = Math.round((correct / questions.length) * 100);
    setScore(pct);
    setSubmitted(true);

    // Notify parent
    onTestComplete?.(pct);
  };

  const allAnswered = questions && Object.keys(selectedAnswers).length === questions.length;
  const passed = score !== null && score >= TEST_PASS_THRESHOLD;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <LoadingSpinner size="lg" text="Generating your quiz..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <p className="text-danger mb-4">{error}</p>
        <button
          onClick={loadTest}
          className="text-sm text-primary-light hover:underline cursor-pointer"
        >
          🔄 Retry
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-4">
      {/* Score result banner */}
      {submitted && (
        <div className={`rounded-2xl p-5 text-center animate-scale-in ${
          passed
            ? 'bg-success/10 border border-success/30'
            : 'bg-danger/10 border border-danger/30'
        }`}>
          <div className="text-4xl mb-2">{passed ? '🎉' : '📚'}</div>
          <p className={`text-2xl font-bold mb-1 ${passed ? 'text-success' : 'text-danger'}`}>
            {score}%
          </p>
          <p className={`text-sm ${passed ? 'text-success' : 'text-danger'}`}>
            {passed
              ? 'Great job! Module complete! Next module unlocked 🔓'
              : `Need ${TEST_PASS_THRESHOLD}% to pass. Review your notes and try again!`}
          </p>
          {!passed && (
            <button
              onClick={loadTest}
              className="mt-3 px-4 py-2 rounded-lg bg-primary/20 text-primary-light text-sm font-medium hover:bg-primary/30 transition-colors cursor-pointer"
            >
              🔄 Retry with new questions
            </button>
          )}
        </div>
      )}

      {/* Questions */}
      {questions?.map((q, qi) => {
        const userAnswer = selectedAnswers[q.id];
        const isCorrect = submitted && userAnswer === q.correctIndex;
        const isWrong = submitted && userAnswer !== undefined && userAnswer !== q.correctIndex;

        return (
          <div key={q.id} className="glass rounded-2xl p-5">
            <p className="text-sm font-medium text-text mb-3">
              <span className="text-primary-light mr-2">Q{qi + 1}.</span>
              {q.question}
            </p>

            <div className="space-y-2">
              {q.options?.map((option, oi) => {
                const isSelected = userAnswer === oi;
                const isCorrectOption = q.correctIndex === oi;

                let optionClass = 'bg-surface-2 border-border hover:border-primary/30 hover:bg-surface-3';
                if (submitted) {
                  if (isCorrectOption) {
                    optionClass = 'bg-success/10 border-success/50 text-success';
                  } else if (isSelected && !isCorrectOption) {
                    optionClass = 'bg-danger/10 border-danger/50 text-danger';
                  } else {
                    optionClass = 'bg-surface-2 border-border opacity-50';
                  }
                } else if (isSelected) {
                  optionClass = 'bg-primary/15 border-primary/50 text-primary-light';
                }

                return (
                  <button
                    key={oi}
                    onClick={() => handleSelect(q.id, oi)}
                    disabled={submitted}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm transition-all cursor-pointer disabled:cursor-default ${optionClass}`}
                  >
                    <span className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs shrink-0 ${
                      isSelected ? 'border-current bg-current/10' : 'border-current/30'
                    }`}>
                      {String.fromCharCode(65 + oi)}
                    </span>
                    <span className="flex-1">{option}</span>
                    {submitted && isCorrectOption && <span>✅</span>}
                    {submitted && isSelected && !isCorrectOption && <span>❌</span>}
                  </button>
                );
              })}
            </div>

            {/* Explanation (shown after submit) */}
            {submitted && (
              <div className={`mt-3 px-4 py-2 rounded-lg text-xs animate-fade-in ${
                isCorrect ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
              }`}>
                💡 {q.explanation}
              </div>
            )}
          </div>
        );
      })}

      {/* Submit button */}
      {!submitted && (
        <button
          onClick={handleSubmit}
          disabled={!allAnswered}
          className="w-full py-3 rounded-xl gradient-primary text-white font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          {allAnswered ? '📝 Submit Answers' : `Answer all ${questions?.length || 5} questions to submit`}
        </button>
      )}
    </div>
  );
}
