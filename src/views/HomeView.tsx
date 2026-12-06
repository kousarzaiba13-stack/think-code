import React, { useState } from 'react';
import {
  GraduationCap,
  Wand2,
  AlertCircle,
  Lock,
  ArrowRight,
  Code2,
  MessageCircleQuestion,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { CodeEditor } from '../components/CodeEditor';
import { SAMPLE_BUG_PRESETS } from '../data/seedSessions';
import { DebugSession, ExperienceLevel } from '../types';
import { formatDateLabel } from '../utils/storage';

interface HomeViewProps {
  onStartSession: (session: DebugSession) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onStartSession }) => {
  const defaultPreset = SAMPLE_BUG_PRESETS[0];
  const [presetIndex, setPresetIndex] = useState(0);
  const [language, setLanguage] = useState('Python 3.12');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>('beginner');
  const [problemDesc, setProblemDesc] = useState(defaultPreset.problemDesc);
  const [code, setCode] = useState(defaultPreset.code);
  const [errorMessage, setErrorMessage] = useState(defaultPreset.errorMessage);
  const [formError, setFormError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleLoadSample = () => {
    const nextIdx = (presetIndex + 1) % SAMPLE_BUG_PRESETS.length;
    const preset = SAMPLE_BUG_PRESETS[nextIdx];
    setPresetIndex(nextIdx);
    setProblemDesc(preset.problemDesc);
    setCode(preset.code);
    setErrorMessage(preset.errorMessage);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setFormError('Please paste a few lines of Python code before starting your session.');
      return;
    }
    setFormError(null);

    // Check if matches a built-in preset code directly for instant start, or analyze via Gemini API
    const matchingPreset = SAMPLE_BUG_PRESETS.find(
      (p) => p.code.trim() === code.trim() && p.problemDesc.trim() === problemDesc.trim()
    );

    if (matchingPreset) {
      setIsAnalyzing(true);
      try {
        const res = await fetch('/api/code/run', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code,
            tests: matchingPreset.tests,
          }),
        });
        const runData = res.ok ? await res.json() : null;
        const now = Date.now();
        const session: DebugSession = {
          id: `session-${now}`,
          title: matchingPreset.title,
          filename: matchingPreset.filename,
          language,
          experienceLevel,
          problemDesc: problemDesc.trim() || matchingPreset.problemDesc,
          code,
          errorMessage: errorMessage.trim(),
          concept: matchingPreset.concept,
          conceptExplanation: matchingPreset.conceptExplanation,
          bugCategory: matchingPreset.bugCategory,
          shortError: matchingPreset.shortError,
          dateLabel: formatDateLabel(now),
          createdAt: now,
          elapsedSeconds: 0,
          attempts: 1,
          hintsUsed: 0,
          hintLevel: 1,
          status: runData?.allPassed ? 'solved' : 'in-progress',
          diagnosisSummary: matchingPreset.diagnosisSummary,
          levelReason: 'Selected Step 1: Observation',
          messages: [
            {
              id: `m-${now}`,
              role: 'tutor',
              text: matchingPreset.initialQuestion,
              timestamp: now,
            },
          ],
          tests:
            runData?.results ||
            matchingPreset.tests.map((t, i) => ({
              ...t,
              status: i === 0 ? 'failed' : 'queued',
              output: i === 0 ? errorMessage || 'Ready to run' : 'Queued after fix',
            })),
          nextExerciseId: 'ex-loop-bounds',
        };
        onStartSession(session);
      } finally {
        setIsAnalyzing(false);
      }
      return;
    }

    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/session/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          problemDesc,
          errorMessage,
          experienceLevel,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not start debugging session.');
      }

      const analysis = data.analysis;
      const runOutcome = data.initialTestOutcome;
      const now = Date.now();

      const session: DebugSession = {
        id: `session-${now}`,
        title: analysis.title || 'Custom Python Debug',
        filename: analysis.filename || 'main.py',
        language,
        experienceLevel,
        problemDesc: problemDesc.trim() || 'Debug the provided Python snippet.',
        code,
        errorMessage: errorMessage.trim(),
        concept: analysis.concept || 'Debugging',
        conceptExplanation:
          analysis.conceptExplanation ||
          'Trace variable values line by line to see where reality diverges from expectations.',
        bugCategory: analysis.bugCategory || 'Logic Bug',
        shortError: analysis.shortError || 'Bug',
        dateLabel: formatDateLabel(now),
        createdAt: now,
        elapsedSeconds: 0,
        attempts: 1,
        hintsUsed: 0,
        hintLevel: 1,
        status: runOutcome?.allPassed ? 'solved' : 'in-progress',
        diagnosisSummary: analysis.diagnosisSummary || 'Analyzed code snippet',
        levelReason: 'Selected Step 1: Observation',
        messages: [
          {
            id: `m-${now}`,
            role: 'tutor',
            text:
              analysis.initialQuestion ||
              'Walk me through what you expect each line to do on a small example input.',
            timestamp: now,
          },
        ],
        tests:
          runOutcome?.results ||
          (analysis.tests || []).map((t: { id: string; name: string; description: string; assertionCode: string }, i: number) => ({
            ...t,
            status: i === 0 ? 'failed' : 'queued',
            output: i === 0 ? errorMessage || 'Pending run' : 'Queued after fix',
          })),
        nextExerciseId: 'ex-dict-get',
      };
      onStartSession(session);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the tutor right now. Please try again.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 md:px-8 py-8 md:py-12 flex flex-col gap-12">
      {/* Hero */}
      <section className="text-center max-w-2xl mx-auto flex flex-col items-center gap-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface border border-light-outline text-light-primary text-[13px] leading-[18px] font-medium shadow-sm">
          <GraduationCap className="w-4 h-4 text-pink-500" aria-hidden="true" />
          <span>Socratic Debugging Tutor</span>
        </span>
        <h1 className="font-[family-name:var(--font-headline)] text-[28px] leading-[34px] md:text-[36px] md:leading-[44px] tracking-[-0.5px] md:tracking-[-0.75px] font-extrabold text-light-on-surface text-balance">
          Don&apos;t just fix the bug. Understand it.
        </h1>
        <p className="text-[16px] leading-[26px] text-light-on-surface-variant text-pretty">
          ThinkCode guides you with questions, not answers. Paste your buggy code below and learn
          to spot the root cause yourself.
        </p>
      </section>

      {/* New Session Card */}
      <section
        aria-labelledby="new-session-heading"
        className="bg-light-surface border border-light-outline rounded-[20px] p-6 md:p-8 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2
              id="new-session-heading"
              className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface"
            >
              Start a New Debugging Session
            </h2>
            <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
              Take your time — paste any snippet you&apos;re stuck on.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[12px] bg-light-surface-variant text-light-primary hover:bg-light-primary-container text-[13px] leading-[18px] font-medium transition-colors duration-200 w-fit whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Wand2 className="w-4 h-4" aria-hidden="true" />
            <span>Load sample bug</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {/* Language & Level row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-[14px] leading-[20px] font-medium text-light-on-surface">
                Language
              </span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-[12px] border border-light-outline bg-light-surface px-4 py-3 text-[14px] leading-[22px] text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary-container focus:outline-none"
              >
                <option value="Python 3.12">Python 3.12</option>
                <option value="Python 3.10">Python 3.10</option>
              </select>
            </label>

            <div className="flex flex-col gap-1">
              <span className="text-[14px] leading-[20px] font-medium text-light-on-surface">
                Experience Level
              </span>
              <div
                role="radiogroup"
                aria-label="Experience level"
                className="grid grid-cols-2 p-1 rounded-[12px] bg-light-surface-variant border border-light-outline"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={experienceLevel === 'beginner'}
                  onClick={() => setExperienceLevel('beginner')}
                  className={`px-3 py-2 rounded-[8px] text-[14px] leading-[20px] font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                    experienceLevel === 'beginner'
                      ? 'bg-light-surface text-light-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  Beginner
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={experienceLevel === 'intermediate'}
                  onClick={() => setExperienceLevel('intermediate')}
                  className={`px-3 py-2 rounded-[8px] text-[14px] leading-[20px] font-medium transition-all duration-200 whitespace-nowrap cursor-pointer ${
                    experienceLevel === 'intermediate'
                      ? 'bg-light-surface text-light-primary shadow-sm'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  Intermediate
                </button>
              </div>
            </div>
          </div>

          {/* Problem description */}
          <label className="flex flex-col gap-1">
            <span className="text-[14px] leading-[20px] font-medium text-light-on-surface">
              What should this code do?
            </span>
            <textarea
              rows={2}
              value={problemDesc}
              onChange={(e) => setProblemDesc(e.target.value)}
              placeholder="e.g., Return the largest number in a list of positive integers."
              className="w-full rounded-[12px] border border-light-outline bg-light-surface px-4 py-3 text-[14px] leading-[22px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-container focus:outline-none"
            />
          </label>

          {/* Dark Indigo Code Editor */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="homeCodeInput"
                className="text-[14px] leading-[20px] font-medium text-light-on-surface"
              >
                Your Code
              </label>
              <span className="font-[family-name:var(--font-code)] text-[12px] leading-[18px] text-light-on-surface-variant">
                main.py
              </span>
            </div>
            <CodeEditor
              id="homeCodeInput"
              value={code}
              onChange={setCode}
              filename="buggy_snippet.py"
              variant="home"
              minRows={6}
            />
          </div>

          {/* Error textbox */}
          <label className="flex flex-col gap-1">
            <span className="text-[14px] leading-[20px] font-medium text-light-on-surface">
              Error Message / Traceback
            </span>
            <input
              type="text"
              value={errorMessage}
              onChange={(e) => setErrorMessage(e.target.value)}
              placeholder="Paste the error you see (optional)"
              className="w-full rounded-[12px] border border-light-outline bg-light-surface px-4 py-3 font-[family-name:var(--font-code)] text-[14px] leading-[22px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-container focus:outline-none"
            />
          </label>

          {/* Validation or API error alert */}
          {formError && (
            <div
              role="alert"
              className="flex items-center gap-2 px-4 py-3 rounded-[12px] bg-error-container text-on-error-container text-[14px] leading-[22px]"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formError}</span>
            </div>
          )}

          {/* Primary CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <p className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-light-primary" aria-hidden="true" />
              <span>Strict Tutor Mode: never spoils the answer</span>
            </p>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[14px] leading-[20px] font-medium shadow-[0_4px_20px_rgba(124,58,237,0.22)] hover:-translate-y-0.5 hover:shadow-[0_8px_32px_rgba(236,72,153,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-all duration-200 disabled:opacity-70 disabled:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Preparing Session...</span>
                </>
              ) : (
                <>
                  <span>Start Debugging</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* How it works 3-step row */}
      <section aria-labelledby="how-it-works-heading" className="flex flex-col gap-4">
        <h2
          id="how-it-works-heading"
          className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface text-center"
        >
          How ThinkCode works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.06)] flex flex-col gap-2 h-full">
            <div className="w-10 h-10 rounded-[12px] bg-light-primary-container text-light-primary inline-flex items-center justify-center">
              <Code2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface">
              Paste your code
            </h3>
            <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
              Drop in your buggy Python snippet and the error message you ran into.
            </p>
          </article>

          <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.06)] flex flex-col gap-2 h-full">
            <div className="w-10 h-10 rounded-[12px] bg-pink-100 text-on-pink-100 inline-flex items-center justify-center">
              <MessageCircleQuestion className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface">
              Think with hints
            </h3>
            <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
              Step up the 4-level Hint Ladder from gentle observation to micro-examples.
            </p>
          </article>

          <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.06)] flex flex-col gap-2 h-full">
            <div className="w-10 h-10 rounded-[12px] bg-success-container text-on-success-container inline-flex items-center justify-center">
              <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface">
              Fix and learn
            </h3>
            <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
              Edit the code yourself, pass the tests, and track concepts you master.
            </p>
          </article>
        </div>
      </section>
    </main>
  );
};
