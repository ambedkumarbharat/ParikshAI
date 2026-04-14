import { useState, useEffect, useRef } from 'react';
import { generateNotes } from '../../services/gemini';
import { getModuleContent, saveModuleContent } from '../../services/firestore';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

/**
 * Parse structured notes into sections for premium display.
 * @param {string} text - Raw markdown notes.
 * @returns {object} Parsed sections.
 */
function parseNotesSections(text) {
  if (!text) return { overview: '', keyPoints: [], importantFacts: [], examTip: '' };

  const overview = text.match(/## Overview\n([\s\S]*?)(?=## |$)/i)?.[1]?.trim() || '';
  const keyPoints = text.match(/## Key Points\n([\s\S]*?)(?=## |$)/i)?.[1]
    ?.split('\n')
    .filter((l) => l.startsWith('-') || l.startsWith('•') || l.startsWith('*'))
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean) || [];
  const importantFacts = text.match(/## Important Facts\n([\s\S]*?)(?=## |$)/i)?.[1]
    ?.split('\n')
    .filter((l) => l.startsWith('-') || l.startsWith('•') || l.startsWith('*'))
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean) || [];
  const examTip = text.match(/## Exam Tip\n([\s\S]*?)(?=## |$)/i)?.[1]?.trim() || '';

  return { overview, keyPoints, importantFacts, examTip };
}

/**
 * NotesTab — Premium structured notes display with skeleton loading,
 * error retry, copy and download actions.
 */
export default function NotesTab({ module, profile, uid, onSwitchToTest }) {
  const [notes, setNotes] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const notesRef = useRef(null);

  useEffect(() => {
    if (!module || !uid) return;
    loadNotes();
  }, [module?.id]);

  const loadNotes = async () => {
    setLoading(true);
    setError(null);

    try {
      // Check Firestore cache FIRST
      const cached = await getModuleContent(uid, module.id);
      if (cached?.notes) {
        setNotes(cached.notes);
        setLoading(false);
        return;
      }

      // Only call Gemini if no cache
      const generated = await generateNotes(module.title, profile);
      setNotes(generated);

      // Save to cache immediately
      await saveModuleContent(uid, module.id, { notes: generated });
    } catch (err) {
      console.error('Notes generation failed:', err);
      setError('Could not load notes. This may be a temporary issue.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(notes || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = notes || '';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadPDF = async () => {
    if (!notesRef.current) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(notesRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#1E1E2E', // Default dark surface color
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${module.title.replace(/\s+/g, '_')}_Notes.pdf`);
    } catch (err) {
      console.error('Failed to generate PDF:', err);
      alert('Could not generate PDF. Please try copying the notes instead.');
    } finally {
      setDownloading(false);
    }
  };

  // Skeleton loading state
  if (loading) {
    return (
      <div className="animate-pulse space-y-4 py-2">
        <div className="h-6 w-56 bg-surface-3 rounded-md"></div>
        <div className="glass rounded-2xl p-5 space-y-3">
          <div className="h-4 w-full bg-surface-3 rounded"></div>
          <div className="h-4 w-5/6 bg-surface-3 rounded"></div>
          <div className="h-4 w-4/6 bg-surface-3 rounded"></div>
        </div>
        <div className="glass rounded-2xl p-5 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-5 h-5 rounded-full bg-surface-3 shrink-0"></div>
              <div className="h-3 flex-1 bg-surface-3 rounded"></div>
            </div>
          ))}
        </div>
        <div className="glass rounded-2xl p-5 space-y-2">
          <div className="h-3 w-3/4 bg-surface-3 rounded"></div>
          <div className="h-3 w-2/3 bg-surface-3 rounded"></div>
          <div className="h-3 w-1/2 bg-surface-3 rounded"></div>
        </div>
      </div>
    );
  }

  // Error state with retry
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="text-4xl mb-4">⚠️</div>
        <p className="text-danger text-sm font-medium mb-2">{error}</p>
        <p className="text-text-muted text-xs mb-4">Check your internet connection or try again in a few seconds.</p>
        <button
          onClick={loadNotes}
          className="px-5 py-2.5 rounded-xl bg-primary/20 text-primary-light text-sm font-medium hover:bg-primary/30 transition-colors cursor-pointer"
        >
          🔄 Try Again
        </button>
      </div>
    );
  }

  const sections = parseNotesSections(notes);
  const hasStructuredNotes = sections.overview || sections.keyPoints.length > 0;

  return (
    <div className="animate-fade-in space-y-4">
      {/* Module header + actions */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="text-lg">📝</span>
          <h3 className="text-sm font-semibold text-text">Study Notes</h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDownloadPDF}
            disabled={downloading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-border text-xs text-text-muted hover:text-text transition-colors cursor-pointer"
          >
            {downloading ? '⏳ PDF...' : '📄 Download PDF'}
          </button>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-border text-xs text-text-muted hover:text-text transition-colors cursor-pointer"
          >
            {copied ? '✅ Copied!' : '📋 Copy'}
          </button>
        </div>
      </div>

      <div ref={notesRef} className="space-y-4 bg-surface p-2 -m-2 rounded">
        {/* Render structured or fallback */}
        {hasStructuredNotes ? (
          <>
            {/* Overview */}
          {sections.overview && (
            <div className="notes-overview glass rounded-2xl p-5" style={{ borderLeft: '3px solid var(--color-primary)' }}>
              <h4 className="text-xs font-bold text-primary-light uppercase tracking-wider mb-2">📌 Overview</h4>
              <p className="text-sm text-text-secondary leading-relaxed">{sections.overview}</p>
            </div>
          )}

          {/* Key Points */}
          {sections.keyPoints.length > 0 && (
            <div className="glass rounded-2xl p-5">
              <h4 className="text-xs font-bold text-primary-light uppercase tracking-wider mb-3">🔑 Key Points</h4>
              <ul className="space-y-2">
                {sections.keyPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-text-secondary">
                    <span className="w-5 h-5 rounded-full gradient-primary flex items-center justify-center text-[10px] text-white font-bold shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Important Facts */}
          {sections.importantFacts.length > 0 && (
            <div className="glass rounded-2xl p-5">
              <h4 className="text-xs font-bold text-warning uppercase tracking-wider mb-3">⭐ Important for Exam</h4>
              <ul className="space-y-2">
                {sections.importantFacts.map((fact, i) => (
                  <li
                    key={i}
                    className="text-sm text-text-secondary px-4 py-2.5 rounded-lg"
                    style={{ background: 'rgba(245, 158, 11, 0.06)' }}
                  >
                    {fact}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Exam Tip */}
          {sections.examTip && (
            <div
              className="rounded-2xl p-4 text-sm"
              style={{
                background: 'rgba(34, 197, 94, 0.06)',
                border: '1px solid rgba(34, 197, 94, 0.15)',
              }}
            >
              <span className="font-semibold text-success">💡 Exam Tip: </span>
              <span className="text-text-secondary">{sections.examTip}</span>
            </div>
          )}
        </>
      ) : (
        /* Fallback: render raw markdown if parsing fails */
        <div className="glass rounded-2xl p-6">
          <div className="markdown-content text-sm text-text-secondary whitespace-pre-wrap leading-relaxed">
            {notes}
          </div>
        </div>
      )}
      </div>

      {/* Ready for test CTA */}
      <div className="flex justify-end pt-2">
        <button
          onClick={() => onSwitchToTest?.()}
          className="px-5 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
        >
          Ready? Take the Test →
        </button>
      </div>
    </div>
  );
}
