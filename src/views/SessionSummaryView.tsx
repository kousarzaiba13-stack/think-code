import React from 'react';
import {
  Sparkles,
  CheckCircle2,
  Award,
  Compass,
  ArrowRight,
  Plus,
  BarChart3,
} from 'lucide-react';
import { DebugSession, RecommendedExercise } from '../types';
import { RECOMMENDED_EXERCISES } from '../data/seedSessions';
import { formatDuration } from '../utils/storage';
import { FormattedText } from '../components/FormattedText';

interface SessionSummaryViewProps {
  session: DebugSession;
  onNewSession: () => void;
  onViewProfile: () => void;
  onStartExercise: (exercise: RecommendedExercise) => void;
}

const HINT_STEP_NAMES: Record<number, string> = {
  1: 'Observation',
  2: 'Concept',
  3: 'Direction',
  4: 'Micro-ex',
};

export const SessionSummaryView: React.FC<SessionSummaryViewProps> = ({
  session,
  onNewSession,
  onViewProfile,
  onStartExercise,
}) => {
  const passedCount = session.tests.filter((t) => t.status === 'passed').length;
  const totalCount = session.tests.length;

  const nextExercise =
    RECOMMENDED_EXERCISES.find((e) => e.id === session.nextExerciseId) ||
    RECOMMENDED_EXERCISES[1];

  const practicedTags =
    session.practicedTags && session.practicedTags.length > 0
      ? session.practicedTags
      : [session.concept, session.shortError, 'Python Debugging'];

  const stillTricky =
    session.stillTricky ||
    `Double-check edge cases for ${session.concept.toLowerCase()} — tracing with a tiny 2-item input makes boundary mistakes easy to spot.`;

  const subtitle =
    session.celebrationSubtitle ||
    `You tracked down the ${session.shortError} in \`${session.filename}\` without revealing the answer.`;

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-4 md:px-8 py-8 md:py-12 flex flex-col gap-8">
      {/* Success Celebration Header */}
      <section className="text-center flex flex-col items-center gap-3">
        <div className="w-16 h-16 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shadow-[0_8px_24px_rgba(16,185,129,0.22)]">
          <Sparkles className="w-8 h-8" aria-hidden="true" />
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container text-[13px] leading-[18px] font-medium tabular-nums">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            Session Complete · {passedCount} / {totalCount} tests passed
          </span>
        </span>
        <h1 className="font-[family-name:var(--font-headline)] text-[28px] leading-[34px] md:text-[36px] md:leading-[44px] tracking-[-0.5px] md:tracking-[-0.75px] font-extrabold text-light-on-surface text-balance">
          Nice work, you found it!
        </h1>
        <p className="text-[16px] leading-[26px] text-light-on-surface-variant max-w-xl">
          <FormattedText text={subtitle} />
        </p>
      </section>

      {/* Stat Cards */}
      <section aria-label="Session statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-1 h-full">
          <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant">
            Attempts
          </span>
          <span className="font-[family-name:var(--font-headline)] text-[28px] leading-[36px] tracking-[-0.5px] font-bold text-light-on-surface tabular-nums">
            {session.attempts}
          </span>
          <span className="text-[13px] leading-[18px] font-medium text-on-success-container">
            {session.attempts <= 2 ? 'Quick solve' : 'Steady pace'}
          </span>
        </article>

        <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-1 h-full">
          <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant">
            Hints used
          </span>
          <span className="font-[family-name:var(--font-headline)] text-[28px] leading-[36px] tracking-[-0.5px] font-bold text-light-primary tabular-nums">
            {session.hintsUsed} / 4
          </span>
          <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant">
            {session.hintsUsed === 0
              ? 'Solved solo'
              : `Stopped at ${HINT_STEP_NAMES[session.hintLevel] || 'Concept'}`}
          </span>
        </article>

        <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-1 h-full">
          <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant">
            Time taken
          </span>
          <span className="font-[family-name:var(--font-headline)] text-[28px] leading-[36px] tracking-[-0.5px] font-bold text-light-on-surface tabular-nums">
            {formatDuration(session.elapsedSeconds)}
          </span>
          <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant">
            Focused session
          </span>
        </article>

        <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-1 h-full">
          <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant">
            Concept learned
          </span>
          <span className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
            {session.concept}
          </span>
          <span className="text-[13px] leading-[18px] font-medium text-on-pink-100">
            Python {session.experienceLevel === 'beginner' ? 'Basics' : 'Core'}
          </span>
        </article>
      </section>

      {/* What you practiced + Still tricky */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-3 h-full">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-[12px] bg-light-primary-container text-light-primary inline-flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" aria-hidden="true" />
            </span>
            <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
              What you practiced
            </h2>
          </div>
          <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
            Concepts you actively reasoned through during this session:
          </p>
          <div className="flex flex-wrap gap-2">
            {practicedTags.map((tag, i) => (
              <span
                key={tag}
                className={`px-3 py-1 rounded-full text-[13px] leading-[18px] font-medium ${
                  i === practicedTags.length - 1
                    ? 'bg-pink-100 text-on-pink-100'
                    : 'bg-light-primary-container text-light-on-primary-container'
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
        </article>

        <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-3 h-full">
          <div className="flex items-center gap-2">
            <span className="w-9 h-9 rounded-[12px] bg-warning-container text-on-warning-container inline-flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5" aria-hidden="true" />
            </span>
            <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
              Still tricky
            </h2>
          </div>
          <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
            <FormattedText text={stillTricky} />
          </p>
        </article>
      </div>

      {/* Next Exercise Card with Gradient Border */}
      <div className="p-0.5 rounded-[20px] bg-gradient-to-br from-light-primary to-pink-500 shadow-[0_8px_32px_rgba(124,58,237,0.14)]">
        <article className="bg-light-surface rounded-[18px] p-6 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-[13px] leading-[18px] font-medium text-light-primary uppercase tracking-wide">
              Recommended Next Exercise
            </span>
            <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
              {nextExercise.title}
            </h2>
            <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
              {nextExercise.description} · {nextExercise.duration}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartExercise(nextExercise)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[14px] leading-[20px] font-medium shrink-0 hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap cursor-pointer"
          >
            <span>Try it</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </article>
      </div>

      {/* Bottom Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onNewSession}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[14px] leading-[20px] font-medium hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Session</span>
        </button>
        <button
          type="button"
          onClick={onViewProfile}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[12px] bg-light-surface border border-light-primary text-light-primary text-[14px] leading-[20px] font-medium hover:bg-light-primary-container transition-colors duration-200 whitespace-nowrap cursor-pointer"
        >
          <BarChart3 className="w-4 h-4" aria-hidden="true" />
          <span>View Profile</span>
        </button>
      </div>
    </main>
  );
};
