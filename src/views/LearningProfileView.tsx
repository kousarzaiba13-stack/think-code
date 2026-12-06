import React, { useMemo, useState } from 'react';
import { Plus, Sprout, ArrowRight, TrendingDown } from 'lucide-react';
import { DebugSession, RecommendedExercise } from '../types';
import { RECOMMENDED_EXERCISES } from '../data/seedSessions';

interface LearningProfileViewProps {
  sessions: DebugSession[];
  onNewSession: () => void;
  onStartExercise: (exercise: RecommendedExercise) => void;
}

export const LearningProfileView: React.FC<LearningProfileViewProps> = ({
  sessions,
  onNewSession,
  onStartExercise,
}) => {
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const analytics = useMemo(() => {
    // Base historical counts combined with live user sessions
    const baseMistakes: Record<string, number> = {
      'IndexError (Off-by-one)': 4,
      'Loop Boundary Conditions': 2,
      'NoneType AttributeError': 1,
      'Dictionary KeyError': 0,
    };

    sessions.forEach((s) => {
      if (s.bugCategory in baseMistakes) {
        baseMistakes[s.bugCategory] += 1;
      } else {
        baseMistakes[s.bugCategory] = (baseMistakes[s.bugCategory] || 0) + 1;
      }
    });

    const mistakeEntries = Object.entries(baseMistakes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const totalMistakes = mistakeEntries.reduce((acc, [, v]) => acc + v, 0);
    const maxMistake = Math.max(1, ...mistakeEntries.map(([, v]) => v));

    // Concept rings
    const conceptMap: Record<
      string,
      { label: string; basePct: number; baseCount: number; stroke: string }
    > = {
      'List Indexing': {
        label: 'List Indexing',
        basePct: 78,
        baseCount: 5,
        stroke: '#7C3AED',
      },
      'For Loops': {
        label: 'For Loops',
        basePct: 70,
        baseCount: 4,
        stroke: '#EC4899',
      },
      Conditionals: {
        label: 'Conditionals',
        basePct: 86,
        baseCount: 7,
        stroke: '#10B981',
      },
      Dictionaries: {
        label: 'Dictionaries',
        basePct: 40,
        baseCount: 1,
        stroke: '#8B5CF6',
      },
    };

    sessions.forEach((s) => {
      if (conceptMap[s.concept]) {
        conceptMap[s.concept].baseCount += 1;
        if (s.status === 'solved') {
          conceptMap[s.concept].basePct = Math.min(98, conceptMap[s.concept].basePct + 4);
        }
      }
    });

    const conceptRings = Object.values(conceptMap);

    // Hint dependency trend
    const solvedSessions = sessions.filter((s) => s.status === 'solved');
    const avgHintsNow =
      solvedSessions.length > 0
        ? solvedSessions.reduce((acc, s) => acc + s.hintsUsed, 0) / solvedSessions.length
        : 1.1;
    const nowY = Math.round(Math.min(124, Math.max(30, 130 - (avgHintsNow / 4) * 100)));
    const pctDrop = Math.max(12, Math.round(((3.2 - avgHintsNow) / 3.2) * 100));

    return {
      mistakeEntries,
      totalMistakes,
      maxMistake,
      conceptRings,
      nowY,
      pctDrop,
    };
  }, [sessions]);

  const showEmpty = previewEmpty || sessions.length === 0;

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-8">
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-headline)] text-[28px] leading-[34px] md:text-[36px] md:leading-[44px] tracking-[-0.5px] md:tracking-[-0.75px] font-extrabold text-light-on-surface text-balance">
            Welcome back, Maya
          </h1>
          <p className="text-[16px] leading-[26px] text-light-on-surface-variant">
            Here is how your debugging intuition has grown across your recent sessions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewEmpty((prev) => !prev)}
            className="px-4 py-2 rounded-[12px] bg-light-surface border border-light-outline text-light-on-surface-variant hover:text-light-primary text-[13px] leading-[18px] font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer"
          >
            {previewEmpty ? 'Show Analytics' : 'Preview Empty State'}
          </button>
          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[13px] leading-[18px] font-medium whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Session</span>
          </button>
        </div>
      </section>

      {showEmpty ? (
        <section className="bg-light-surface border border-light-outline rounded-[20px] p-12 text-center flex flex-col items-center gap-4 shadow-[0_4px_24px_rgba(124,58,237,0.08)]">
          <div className="w-20 h-20 rounded-full bg-light-primary-container text-light-primary inline-flex items-center justify-center">
            <Sprout className="w-10 h-10" aria-hidden="true" />
          </div>
          <div className="max-w-md flex flex-col gap-1">
            <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] font-semibold text-light-on-surface">
              Complete a session to see your progress
            </h2>
            <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
              Once you finish your first debugging session, your recurring mistakes, concept mastery,
              and hint trends will appear here.
            </p>
          </div>
          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[14px] leading-[20px] font-medium cursor-pointer"
          >
            <span>Start Your First Session</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      ) : (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Recurring Mistakes Bar Chart */}
            <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-4 h-full">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
                    Recurring Mistakes
                  </h2>
                  <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                    Most frequent bug categories
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-light-surface-variant text-light-on-surface-variant text-[13px] leading-[18px] font-medium tabular-nums">
                  {analytics.totalMistakes} total
                </span>
              </div>

              <div className="flex flex-col gap-3 flex-1 justify-center">
                {analytics.mistakeEntries.map(([category, count], index) => {
                  const pct = Math.max(12, Math.round((count / analytics.maxMistake) * 100));
                  const barColors = [
                    'bg-light-primary',
                    'bg-pink-500',
                    'bg-primary-500',
                    'bg-pink-400',
                  ];
                  const countColors = [
                    'text-light-primary',
                    'text-on-pink-100',
                    'text-light-primary',
                    'text-on-pink-100',
                  ];
                  return (
                    <div key={category} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[13px] leading-[18px] font-medium">
                        <span className="text-light-on-surface">{category}</span>
                        <span className={`${countColors[index % 4]} tabular-nums`}>{count}</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-light-surface-variant overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColors[index % 4]} transition-all duration-300`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>

            {/* Hint Dependency Trend Line Chart */}
            <article className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-4 h-full">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
                    Hint Dependency Trend
                  </h2>
                  <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                    Average hints used per session
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container text-[13px] leading-[18px] font-medium tabular-nums">
                  <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>-{analytics.pctDrop}% hints</span>
                </span>
              </div>

              <div className="flex-1 flex flex-col justify-end">
                <svg
                  viewBox="0 0 400 160"
                  className="w-full h-44"
                  role="img"
                  aria-label="Line chart showing average hints decreasing across 5 weeks"
                >
                  <line
                    x1="24"
                    y1="30"
                    x2="376"
                    y2="30"
                    stroke="#E9E3F8"
                    strokeDasharray="4 4"
                  />
                  <line
                    x1="24"
                    y1="80"
                    x2="376"
                    y2="80"
                    stroke="#E9E3F8"
                    strokeDasharray="4 4"
                  />
                  <line x1="24" y1="130" x2="376" y2="130" stroke="#E9E3F8" />
                  <polyline
                    fill="none"
                    stroke="#7C3AED"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={`32,38 118,56 204,88 290,104 368,${analytics.nowY}`}
                  />
                  <circle cx="32" cy="38" r="5" fill="#7C3AED" />
                  <circle cx="118" cy="56" r="5" fill="#7C3AED" />
                  <circle cx="204" cy="88" r="5" fill="#EC4899" />
                  <circle cx="290" cy="104" r="5" fill="#EC4899" />
                  <circle
                    cx="368"
                    cy={analytics.nowY}
                    r="6"
                    fill="#EC4899"
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                  <text
                    x="32"
                    y="150"
                    textAnchor="middle"
                    fill="#6B6788"
                    fontSize="11"
                    fontFamily="DM Sans"
                  >
                    Wk 1
                  </text>
                  <text
                    x="118"
                    y="150"
                    textAnchor="middle"
                    fill="#6B6788"
                    fontSize="11"
                    fontFamily="DM Sans"
                  >
                    Wk 2
                  </text>
                  <text
                    x="204"
                    y="150"
                    textAnchor="middle"
                    fill="#6B6788"
                    fontSize="11"
                    fontFamily="DM Sans"
                  >
                    Wk 3
                  </text>
                  <text
                    x="290"
                    y="150"
                    textAnchor="middle"
                    fill="#6B6788"
                    fontSize="11"
                    fontFamily="DM Sans"
                  >
                    Wk 4
                  </text>
                  <text
                    x="368"
                    y="150"
                    textAnchor="middle"
                    fill="#1E1B3A"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="DM Sans"
                  >
                    Now
                  </text>
                </svg>
              </div>
            </article>
          </div>

          {/* Concepts Practiced with Progress Rings */}
          <section className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
                Concepts Practiced
              </h2>
              <span className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant tabular-nums">
                {sessions.length} sessions tracked
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {analytics.conceptRings.map((ring) => {
                const circumference = 125.6;
                const dashOffset = circumference - (ring.basePct / 100) * circumference;
                return (
                  <div
                    key={ring.label}
                    className="p-4 rounded-[12px] bg-light-surface-variant border border-light-outline flex items-center gap-3"
                  >
                    <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0">
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke="#E9E3F8"
                        strokeWidth="5"
                      />
                      <circle
                        cx="24"
                        cy="24"
                        r="20"
                        fill="none"
                        stroke={ring.stroke}
                        strokeWidth="5"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        transform="rotate(-90 24 24)"
                      />
                      <text
                        x="24"
                        y="28"
                        textAnchor="middle"
                        fill="#1E1B3A"
                        fontSize="11"
                        fontWeight="700"
                        fontFamily="DM Sans"
                      >
                        {ring.basePct}%
                      </text>
                    </svg>
                    <div className="min-w-0">
                      <p className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface truncate">
                        {ring.label}
                      </p>
                      <p className="text-[13px] leading-[18px] font-medium text-light-on-surface-variant tabular-nums">
                        {ring.baseCount} sessions
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Recommended Practice */}
          <section className="bg-light-surface border border-light-outline rounded-[20px] p-6 shadow-[0_4px_24px_rgba(124,58,237,0.08)] flex flex-col gap-3">
            <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
              Recommended Practice
            </h2>
            <div className="divide-y divide-light-outline">
              {RECOMMENDED_EXERCISES.map((ex) => (
                <div
                  key={ex.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface">
                      {ex.title}
                    </p>
                    <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
                      {ex.targetsError} · {ex.level === 'beginner' ? 'Beginner' : 'Intermediate'} ·{' '}
                      {ex.duration}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartExercise(ex)}
                    className="px-4 py-2 rounded-[12px] bg-light-primary-container text-light-on-primary-container text-[13px] leading-[18px] font-medium hover:bg-primary-100 w-fit whitespace-nowrap cursor-pointer"
                  >
                    Practice
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
};
