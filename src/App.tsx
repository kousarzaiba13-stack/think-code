import { useCallback, useEffect, useState } from 'react';
import { AppRoute, TopBar } from './components/TopBar';
import { DebugSession, RecommendedExercise } from './types';
import { createSessionFromExercise, loadSessions, saveSessions } from './utils/storage';
import { HomeView } from './views/HomeView';
import { DebuggingSessionView } from './views/DebuggingSessionView';
import { SessionsHistoryView } from './views/SessionsHistoryView';
import { LearningProfileView } from './views/LearningProfileView';
import { SessionSummaryView } from './views/SessionSummaryView';

export default function App() {
  const [sessions, setSessions] = useState<DebugSession[]>(() => loadSessions());
  const [route, setRoute] = useState<AppRoute>('home');
  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    const initial = loadSessions();
    return initial[0]?.id || '';
  });
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);

  // Persist sessions whenever they update
  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) || sessions[0];

  const handleNavigate = useCallback((nextRoute: AppRoute, sessionId?: string) => {
    if (sessionId) {
      setActiveSessionId(sessionId);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleStartNewSession = useCallback((newSession: DebugSession) => {
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setRoute('session');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleUpdateSession = useCallback((updated: DebugSession) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
  }, []);

  const handleOpenSessionFromHistory = useCallback((session: DebugSession) => {
    setActiveSessionId(session.id);
    setRoute(session.status === 'solved' ? 'summary' : 'session');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleStartRecommendedExercise = useCallback((exercise: RecommendedExercise) => {
    const newSession = createSessionFromExercise(exercise);
    setSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
    setRoute('session');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const hasAmbientBackground = route === 'home' || route === 'summary';

  return (
    <div
      className={`min-h-screen flex flex-col relative overflow-x-hidden ${
        hasAmbientBackground
          ? 'bg-gradient-to-br from-light-surface-variant via-light-background to-pink-100/40'
          : 'bg-light-background'
      }`}
    >
      {/* Soft ambient background blobs on Home & Summary */}
      {route === 'home' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-light-primary-container/60 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-40 -right-24 w-80 h-80 rounded-full bg-pink-100/70 blur-3xl"
          />
        </>
      )}

      <TopBar
        currentRoute={route}
        onNavigate={handleNavigate}
        sessionTitle={activeSession?.title}
        sessionMeta={
          activeSession
            ? `${activeSession.language.split(' ')[0]} · ${
                activeSession.experienceLevel === 'beginner' ? 'Beginner' : 'Intermediate'
              }`
            : undefined
        }
        rightPanelCollapsed={rightPanelCollapsed}
        onToggleRightPanel={() => setRightPanelCollapsed((prev) => !prev)}
        showDemoBadge={sessions.length <= 5}
      />

      {route === 'home' && <HomeView onStartSession={handleStartNewSession} />}

      {route === 'session' && activeSession && (
        <DebuggingSessionView
          session={activeSession}
          rightPanelCollapsed={rightPanelCollapsed}
          onUpdateSession={handleUpdateSession}
          onViewSummary={(s) => handleNavigate('summary', s.id)}
        />
      )}

      {route === 'sessions' && (
        <SessionsHistoryView
          sessions={sessions}
          onNewSession={() => handleNavigate('home')}
          onOpenSession={handleOpenSessionFromHistory}
        />
      )}

      {route === 'profile' && (
        <LearningProfileView
          sessions={sessions}
          onNewSession={() => handleNavigate('home')}
          onStartExercise={handleStartRecommendedExercise}
        />
      )}

      {route === 'summary' && activeSession && (
        <SessionSummaryView
          session={activeSession}
          onNewSession={() => handleNavigate('home')}
          onViewProfile={() => handleNavigate('profile')}
          onStartExercise={handleStartRecommendedExercise}
        />
      )}
    </div>
  );
}
