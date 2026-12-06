import React, { useMemo, useState } from 'react';
import { Plus, Search, Clock, CheckCircle2, FolderSearch } from 'lucide-react';
import { DebugSession } from '../types';

interface SessionsHistoryViewProps {
  sessions: DebugSession[];
  onNewSession: () => void;
  onOpenSession: (session: DebugSession) => void;
}

type FilterStatus = 'all' | 'solved' | 'in-progress';

export const SessionsHistoryView: React.FC<SessionsHistoryViewProps> = ({
  sessions,
  onNewSession,
  onOpenSession,
}) => {
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const solved = sessions.filter((s) => s.status === 'solved').length;
    const inProgress = sessions.filter((s) => s.status === 'in-progress').length;
    return {
      all: sessions.length,
      solved,
      inProgress,
    };
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sessions.filter((s) => {
      const matchesStatus = filter === 'all' || s.status === filter;
      const matchesQuery =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.filename.toLowerCase().includes(q) ||
        s.concept.toLowerCase().includes(q) ||
        s.shortError.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [sessions, filter, query]);

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-8 py-8 flex flex-col gap-6">
      {/* Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-headline)] text-[28px] leading-[34px] md:text-[36px] md:leading-[44px] tracking-[-0.5px] md:tracking-[-0.75px] font-extrabold text-light-on-surface text-balance">
            Your Debugging Sessions
          </h1>
          <p className="text-[16px] leading-[26px] text-light-on-surface-variant">
            Revisit past bugs, review your Socratic hints, or pick up where you left off.
          </p>
        </div>
        <button
          type="button"
          onClick={onNewSession}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[14px] leading-[20px] font-medium w-fit hover:-translate-y-0.5 transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Session</span>
        </button>
      </section>

      {/* Filter Bar */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter sessions by status"
        >
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-full text-[13px] leading-[18px] font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer ${
              filter === 'all'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface border border-light-outline text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            All ({counts.all})
          </button>
          <button
            type="button"
            onClick={() => setFilter('solved')}
            className={`px-4 py-2 rounded-full text-[13px] leading-[18px] font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer ${
              filter === 'solved'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface border border-light-outline text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Solved ({counts.solved})
          </button>
          <button
            type="button"
            onClick={() => setFilter('in-progress')}
            className={`px-4 py-2 rounded-full text-[13px] leading-[18px] font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer ${
              filter === 'in-progress'
                ? 'bg-light-primary text-light-on-primary'
                : 'bg-light-surface border border-light-outline text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            In progress ({counts.inProgress})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <span
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-light-on-surface-variant pointer-events-none"
          >
            <Search className="w-4 h-4" />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search concept or file..."
            aria-label="Search sessions"
            className="w-full rounded-[12px] border border-light-outline bg-light-surface pl-9 pr-4 py-2 text-[14px] leading-[22px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary-container focus:outline-none"
          />
        </div>
      </section>

      {/* Sessions Table or Empty State */}
      {filteredSessions.length > 0 ? (
        <section className="bg-light-surface border border-light-outline rounded-[20px] shadow-[0_4px_24px_rgba(124,58,237,0.08)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline bg-light-surface-variant/60 text-[13px] leading-[18px] font-medium text-light-on-surface-variant">
                  <th className="py-3 px-6">Session</th>
                  <th className="py-3 px-4">Concept</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Attempts</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline">
                {filteredSessions.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-light-surface-variant/40 transition-colors duration-200"
                  >
                    <td className="py-4 px-6">
                      <p className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface">
                        {s.title}
                      </p>
                      <p className="font-[family-name:var(--font-code)] text-[12px] leading-[18px] text-light-on-surface-variant">
                        {s.filename} · {s.shortError}
                      </p>
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container text-[13px] leading-[18px] font-medium whitespace-nowrap">
                        {s.concept}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-[14px] leading-[22px] text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {s.dateLabel}
                    </td>
                    <td className="py-4 px-4 text-[14px] leading-[22px] text-light-on-surface tabular-nums">
                      {s.attempts}
                    </td>
                    <td className="py-4 px-4">
                      {s.status === 'in-progress' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container text-[13px] leading-[18px] font-medium whitespace-nowrap">
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>In progress</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container text-[13px] leading-[18px] font-medium whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Solved</span>
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenSession(s)}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-[12px] text-[13px] leading-[18px] font-medium transition-colors duration-200 whitespace-nowrap cursor-pointer ${
                          s.status === 'in-progress'
                            ? 'bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary hover:opacity-95'
                            : 'bg-light-surface border border-light-outline text-light-primary hover:bg-light-primary-container'
                        }`}
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="bg-light-surface border border-light-outline rounded-[20px] p-12 text-center flex flex-col items-center gap-4 shadow-[0_4px_24px_rgba(124,58,237,0.08)]">
          <div className="w-16 h-16 rounded-full bg-light-primary-container text-light-primary inline-flex items-center justify-center">
            <FolderSearch className="w-8 h-8" aria-hidden="true" />
          </div>
          <div className="max-w-md flex flex-col gap-1">
            <h2 className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] font-semibold text-light-on-surface">
              No matching sessions yet
            </h2>
            <p className="text-[14px] leading-[22px] text-light-on-surface-variant">
              Paste a buggy Python snippet on the Home page to start your next Socratic debugging
              session.
            </p>
          </div>
          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[14px] leading-[20px] font-medium cursor-pointer"
          >
            <span>Start a Session</span>
          </button>
        </section>
      )}
    </main>
  );
};
