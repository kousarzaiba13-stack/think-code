import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  GraduationCap,
  Sparkles,
  Lightbulb,
  Send,
  Check,
  BookOpen,
  WifiOff,
  ArrowRight,
} from 'lucide-react';
import { CodeEditor } from '../components/CodeEditor';
import { FormattedText } from '../components/FormattedText';
import { ChatMessage, DebugSession, HintLevel } from '../types';

interface DebuggingSessionViewProps {
  session: DebugSession;
  rightPanelCollapsed: boolean;
  onUpdateSession: (updated: DebugSession) => void;
  onViewSummary: (session: DebugSession) => void;
}

type MobileTab = 'code' | 'tutor' | 'steps';

const HINT_STEPS: Array<{ level: HintLevel; label: string; shortLabel: string }> = [
  { level: 1, label: 'Observation', shortLabel: '1. Observation' },
  { level: 2, label: 'Concept', shortLabel: '2. Concept' },
  { level: 3, label: 'Direction', shortLabel: '3. Direction' },
  { level: 4, label: 'Micro-ex', shortLabel: '4. Micro-ex' },
];

export const DebuggingSessionView: React.FC<DebuggingSessionViewProps> = ({
  session,
  rightPanelCollapsed,
  onUpdateSession,
  onViewSummary,
}) => {
  const [mobileTab, setMobileTab] = useState<MobileTab>('code');
  const [chatInput, setChatInput] = useState('');
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [isTutorThinking, setIsTutorThinking] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [lastFailedAction, setLastFailedAction] = useState<{
    type: 'reply' | 'hint';
    text?: string;
  } | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // Scroll chat to bottom when messages change or loading indicator toggles
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [session.messages.length, isTutorThinking]);

  // Live timer while session is in-progress
  useEffect(() => {
    if (session.status === 'solved') return;
    const interval = setInterval(() => {
      const current = sessionRef.current;
      if (current.status !== 'solved') {
        onUpdateSession({
          ...current,
          elapsedSeconds: current.elapsedSeconds + 1,
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [session.id, session.status, onUpdateSession]);

  const passedCount = session.tests.filter((t) => t.status === 'passed').length;
  const totalTests = session.tests.length;
  const allPassed = session.status === 'solved' || (totalTests > 0 && passedCount === totalTests);

  const handleCodeChange = (newCode: string) => {
    onUpdateSession({
      ...session,
      code: newCode,
    });
  };

  const handleRunCode = async () => {
    setIsRunningCode(true);
    setTutorError(null);
    try {
      const res = await fetch('/api/code/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: session.code,
          tests: session.tests.map((t) => ({
            id: t.id,
            name: t.name,
            description: t.description,
            assertionCode: t.assertionCode,
          })),
          previousResults: session.tests.map((t) => ({
            id: t.id,
            name: t.name,
            status: t.status,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not execute code.');
      }

      const nextAttempts = session.attempts + 1;
      const nextStatus = data.allPassed ? 'solved' : 'in-progress';

      let updatedSession: DebugSession = {
        ...session,
        tests: data.results,
        attempts: nextAttempts,
        status: nextStatus,
        attemptFeedback: data.attemptFeedback,
        diagnosisSummary: data.allPassed
          ? `All ${data.totalCount} tests passed`
          : data.securityBlocked || data.syntaxError || session.diagnosisSummary,
      };

      onUpdateSession(updatedSession);

      // If all tests passed, fetch personalized summary metadata asynchronously
      if (data.allPassed) {
        try {
          const sumRes = await fetch('/api/session/summary', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: updatedSession.title,
              filename: updatedSession.filename,
              concept: updatedSession.concept,
              messages: updatedSession.messages.map((m) => ({
                role: m.role,
                text: m.text,
              })),
              attempts: updatedSession.attempts,
              hintsUsed: updatedSession.hintsUsed,
            }),
          });
          if (sumRes.ok) {
            const sumData = await sumRes.json();
            updatedSession = {
              ...sessionRef.current,
              celebrationSubtitle: sumData.celebrationSubtitle,
              practicedTags: sumData.practicedTags,
              stillTricky: sumData.stillTricky,
            };
            onUpdateSession(updatedSession);
          }
        } catch {
          // Summary falls back cleanly to session defaults if offline
        }
      }
    } catch (err) {
      setTutorError(
        err instanceof Error
          ? err.message
          : "We couldn't run your code right now. Your code is safe — try again in a moment."
      );
    } finally {
      setIsRunningCode(false);
    }
  };

  const askTutor = async (options: { type: 'reply' | 'hint'; text?: string }) => {
    setTutorError(null);
    setLastFailedAction(null);
    setIsTutorThinking(true);

    let workingMessages = session.messages;
    if (options.type === 'reply' && options.text) {
      const studentMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: 'student',
        text: options.text,
        timestamp: Date.now(),
      };
      workingMessages = [...session.messages, studentMsg];
      onUpdateSession({
        ...session,
        messages: workingMessages,
      });
    }

    try {
      const res = await fetch('/api/tutor/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: session.code,
          problemDesc: session.problemDesc,
          errorMessage: session.errorMessage,
          experienceLevel: session.experienceLevel,
          concept: session.concept,
          messages: workingMessages.map((m) => ({ role: m.role, text: m.text })),
          studentMessage: options.text,
          requestHint: options.type === 'hint',
          currentHintLevel: session.hintLevel,
          consecutiveConfused: session.consecutiveConfused || 0,
          testResults: session.tests.map((t) => ({
            name: t.name,
            status: t.status,
            output: t.output,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "We couldn't reach the tutor right now.");
      }

      const tutorMsg: ChatMessage = {
        id: `m-${Date.now()}-t`,
        role: 'tutor',
        text: data.reply,
        timestamp: Date.now(),
      };

      const nextHintLevel = Math.min(4, Math.max(1, Number(data.hintLevel) || session.hintLevel)) as HintLevel;
      const nextHintsUsed =
        options.type === 'hint' ? Math.min(4, session.hintsUsed + 1) : session.hintsUsed;

      onUpdateSession({
        ...sessionRef.current,
        messages: [...workingMessages, tutorMsg],
        hintLevel: nextHintLevel,
        hintsUsed: nextHintsUsed,
        consecutiveConfused:
          typeof data.consecutiveConfused === 'number'
            ? data.consecutiveConfused
            : sessionRef.current.consecutiveConfused || 0,
        lastEvaluation: data.evaluation || sessionRef.current.lastEvaluation,
        guardrailStatus: data.guardrailStatus || sessionRef.current.guardrailStatus,
        diagnosisSummary: data.diagnosisStep || sessionRef.current.diagnosisSummary,
        levelReason: data.levelReason || sessionRef.current.levelReason,
        concept: data.conceptTitle || sessionRef.current.concept,
        conceptExplanation: data.conceptExplanation || sessionRef.current.conceptExplanation,
      });
    } catch (err) {
      setTutorError(
        err instanceof Error
          ? err.message
          : "We couldn't reach the tutor right now. Your code is safe — try again in a moment."
      );
      setLastFailedAction(options);
    } finally {
      setIsTutorThinking(false);
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || isTutorThinking) return;
    setChatInput('');
    void askTutor({ type: 'reply', text: trimmed });
  };

  const handleRequestHint = () => {
    if (isTutorThinking) return;
    void askTutor({ type: 'hint' });
  };

  const handleRetry = () => {
    if (lastFailedAction) {
      void askTutor(lastFailedAction);
    } else {
      setTutorError(null);
    }
  };

  const currentHintMeta = HINT_STEPS.find((s) => s.level === session.hintLevel) || HINT_STEPS[0];

  return (
    <div className="flex-1 flex flex-col">
      {/* Error Banner */}
      {tutorError && (
        <div
          role="alert"
          className="bg-error-container border-b border-error/30 px-4 md:px-6 py-3"
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-on-error-container text-[14px] leading-[22px]">
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                We couldn&apos;t reach the tutor right now. Your code is safe — try again in a
                moment. ({tutorError})
              </span>
            </div>
            <button
              type="button"
              onClick={handleRetry}
              className="px-3 py-1 rounded-[12px] bg-light-surface text-on-error-container border border-error/40 text-[13px] leading-[18px] font-medium hover:bg-light-background whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {/* Success Banner */}
      {allPassed && (
        <div className="bg-success-container border-b border-success/30 px-4 md:px-6 py-3">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-on-success-container text-[14px] leading-[22px]">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                All {totalTests} tests passed! Nice work spotting the bug in{' '}
                <code className="font-[family-name:var(--font-code)] text-[12px] font-medium">
                  {session.filename}
                </code>
                .
              </span>
            </div>
            <button
              type="button"
              onClick={() => onViewSummary(session)}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[13px] leading-[18px] font-medium hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View Session Summary</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Mobile Tabs (Code | Tutor | Steps) */}
      <div className="lg:hidden bg-light-surface border-b border-light-outline px-4 py-2">
        <div
          role="tablist"
          aria-label="Workspace panels"
          className="grid grid-cols-3 gap-1 bg-light-surface-variant p-1 rounded-[12px]"
        >
          {(['code', 'tutor', 'steps'] as MobileTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={mobileTab === tab}
              onClick={() => setMobileTab(tab)}
              className={`px-3 py-2 rounded-[8px] text-[13px] leading-[18px] font-medium capitalize transition-colors cursor-pointer ${
                mobileTab === tab
                  ? 'bg-light-surface text-light-primary shadow-sm'
                  : 'text-light-on-surface-variant'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Three-Column Desktop Workspace */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Code Editor + Test Results */}
        <section
          className={`${
            mobileTab === 'code' ? 'flex' : 'hidden lg:flex'
          } ${rightPanelCollapsed ? 'lg:col-span-6' : 'lg:col-span-5'} flex-col gap-4`}
        >
          <CodeEditor
            id="sessionCodeEditor"
            value={session.code}
            onChange={handleCodeChange}
            filename={session.filename}
            variant="workspace"
            minRows={8}
            onRun={handleRunCode}
            isRunning={isRunningCode}
          />

          {/* Test Results Panel */}
          <section
            aria-labelledby="test-results-title"
            className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h2
                id="test-results-title"
                className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface"
              >
                Test Results
              </h2>
              <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant tabular-nums">
                {passedCount} / {totalTests} passing
              </span>
            </div>

            {session.attemptFeedback && (
              <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                {session.attemptFeedback.summary}
              </p>
            )}

            <div className="flex flex-col gap-2">
              {session.tests.map((test) => (
                <div
                  key={test.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-[12px] bg-light-surface-variant border border-light-outline"
                >
                  <div className="flex flex-col min-w-0">
                    <span className="font-[family-name:var(--font-code)] text-[12px] leading-[18px] text-light-on-surface truncate">
                      {test.name}
                    </span>
                    <span
                      className={`text-[13px] leading-[20px] truncate ${
                        test.status === 'failed'
                          ? 'font-[family-name:var(--font-code)] text-[12px] text-on-error-container'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      {test.output}
                    </span>
                  </div>

                  {test.status === 'passed' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container text-[13px] leading-[18px] font-medium shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Passed</span>
                    </span>
                  )}
                  {test.status === 'failed' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error-container text-on-error-container text-[13px] leading-[18px] font-medium shrink-0">
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Failed</span>
                    </span>
                  )}
                  {test.status === 'queued' && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container text-[13px] leading-[18px] font-medium shrink-0">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Queued</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </section>

        {/* CENTER COLUMN: Hint Ladder + Socratic Tutor Chat */}
        <section
          className={`${
            mobileTab === 'tutor' ? 'flex' : 'hidden lg:flex'
          } ${
            rightPanelCollapsed ? 'lg:col-span-6' : 'lg:col-span-4'
          } flex-col bg-light-surface border border-light-outline rounded-[20px] shadow-[0_4px_24px_rgba(124,58,237,0.08)] overflow-hidden min-h-[620px] max-h-[780px]`}
        >
          {/* 4-step Hint Ladder Stepper */}
          <div className="p-4 border-b border-light-outline bg-light-surface-variant/60 shrink-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[13px] leading-[18px] font-medium text-light-on-surface">
                Hint Ladder
              </span>
              <span className="text-[13px] leading-[18px] font-medium text-light-primary tabular-nums">
                Step {session.hintLevel} of 4 · {currentHintMeta.label}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {HINT_STEPS.map((step) => {
                const isCompleted = step.level < session.hintLevel;
                const isCurrent = step.level === session.hintLevel;
                return (
                  <div key={step.level} className="flex flex-col gap-1">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        isCompleted
                          ? 'bg-light-primary'
                          : isCurrent
                          ? 'bg-gradient-to-r from-light-primary to-pink-500'
                          : 'bg-light-outline'
                      }`}
                    />
                    <span
                      className={`text-[12px] leading-[16px] truncate ${
                        isCurrent
                          ? 'text-light-on-surface font-semibold'
                          : isCompleted
                          ? 'text-light-primary font-medium'
                          : 'text-light-on-surface-variant'
                      }`}
                    >
                      {step.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 p-4 flex flex-col gap-4 overflow-y-auto">
            {session.messages.map((msg, idx) =>
              msg.role === 'tutor' ? (
                <div key={msg.id} className="flex items-start gap-2 max-w-[92%]">
                  <span className="w-8 h-8 rounded-full bg-light-primary-container text-light-primary inline-flex items-center justify-center shrink-0 mt-0.5">
                    {idx === 0 ? (
                      <GraduationCap className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="bg-pink-100 text-on-pink-100 rounded-[20px] rounded-tl-[8px] px-4 py-3 text-[14px] leading-[22px]">
                    <FormattedText text={msg.text} />
                  </div>
                </div>
              ) : (
                <div
                  key={msg.id}
                  className="flex items-start justify-end gap-2 self-end max-w-[85%]"
                >
                  <div className="bg-light-primary-container text-light-on-primary-container rounded-[20px] rounded-tr-[8px] px-4 py-3 text-[14px] leading-[22px]">
                    <FormattedText text={msg.text} />
                  </div>
                </div>
              )
            )}

            {/* Loading / Typing Dots Bubble */}
            {isTutorThinking && (
              <div className="flex items-start gap-2 max-w-[80%]">
                <span className="w-8 h-8 rounded-full bg-light-primary-container text-light-primary inline-flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </span>
                <div
                  className="bg-pink-100 text-on-pink-100 rounded-[20px] rounded-tl-[8px] px-4 py-3 flex items-center gap-1"
                  aria-label="Tutor is thinking"
                >
                  <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce" />
                  <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce [animation-delay:120ms]" />
                  <span className="w-2 h-2 rounded-full bg-pink-500 animate-bounce [animation-delay:240ms]" />
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Composer + Stuck Button */}
          <div className="p-4 border-t border-light-outline bg-light-surface flex flex-col gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRequestHint}
              disabled={isTutorThinking}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[12px] bg-light-surface border border-pink-500 text-on-pink-100 text-[14px] leading-[20px] font-medium hover:bg-pink-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500 transition-colors duration-200 disabled:opacity-60 cursor-pointer"
            >
              <Lightbulb className="w-4 h-4 text-pink-500" aria-hidden="true" />
              <span>
                {session.hintLevel >= 4
                  ? 'Give me another micro-example'
                  : "I'm stuck, give me a hint"}
              </span>
            </button>

            <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type your answer..."
                aria-label="Reply to tutor"
                disabled={isTutorThinking}
                className="flex-1 rounded-[12px] border border-light-outline bg-light-surface-variant px-4 py-2 text-[14px] leading-[22px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-container focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={isTutorThinking || !chatInput.trim()}
                className="inline-flex items-center justify-center w-10 h-10 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:translate-y-0 shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>

        {/* RIGHT COLUMN (Collapsible): Agent Steps, Concept, Hints Used */}
        {!rightPanelCollapsed && (
          <aside
            className={`${
              mobileTab === 'steps' ? 'flex' : 'hidden lg:flex'
            } lg:col-span-3 flex-col gap-4`}
          >
            {/* Agent Steps Timeline */}
            <section
              aria-labelledby="agent-steps-title"
              className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2
                  id="agent-steps-title"
                  className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface"
                >
                  Agent Steps
                </h2>
                <span className="text-[13px] leading-[18px] font-medium text-light-primary">
                  {isTutorThinking ? 'Thinking' : 'Ready'}
                </span>
              </div>

              <ol className="flex flex-col gap-3">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] leading-[20px] font-medium text-light-on-surface">
                      Diagnosing bug
                    </p>
                    <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                      {session.diagnosisSummary}
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] leading-[20px] font-medium text-light-on-surface">
                      Choosing hint level
                    </p>
                    <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                      {session.levelReason}
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  {isTutorThinking ? (
                    <span className="w-6 h-6 rounded-full bg-light-primary-container text-light-primary inline-flex items-center justify-center shrink-0 mt-0.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-light-primary animate-pulse" />
                    </span>
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-[14px] leading-[20px] font-medium text-light-on-surface">
                      Generating question
                    </p>
                    <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                      {isTutorThinking
                        ? 'Crafting Socratic prompt...'
                        : session.lastEvaluation
                        ? `Evaluated: ${session.lastEvaluation} · Ready for reply`
                        : 'Waiting for your reply'}
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[14px] leading-[20px] font-medium text-light-on-surface">
                      Checking guardrail
                    </p>
                    <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                      {session.guardrailStatus || 'Ensures no code spoilers'}
                    </p>
                  </div>
                </li>
              </ol>
            </section>

            {/* Concept Card */}
            <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-[12px] bg-light-primary-container text-light-primary inline-flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
                <h3 className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface">
                  Concept: {session.concept}
                </h3>
              </div>
              <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                <FormattedText text={session.conceptExplanation} />
              </p>
            </article>

            {/* Hints Used Counter */}
            <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[14px] leading-[20px] font-medium text-light-on-surface">
                  Hints used
                </span>
                <span className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] font-semibold text-light-primary tabular-nums">
                  {session.hintsUsed} / 4
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-variant overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-light-primary to-pink-500 transition-all duration-300"
                  style={{ width: `${Math.min(100, (session.hintsUsed / 4) * 100)}%` }}
                />
              </div>
              <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                Using fewer hints boosts your independence score.
              </p>
            </article>
          </aside>
        )}
      </main>
    </div>
  );
};
