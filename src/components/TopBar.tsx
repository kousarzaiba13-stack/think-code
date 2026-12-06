import React from 'react';
import {
  Sparkles,
  ShieldCheck,
  PanelRightClose,
  PanelRightOpen,
  History,
} from 'lucide-react';

export type AppRoute = 'home' | 'session' | 'sessions' | 'profile' | 'summary';

interface TopBarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, sessionId?: string) => void;
  sessionTitle?: string;
  sessionMeta?: string;
  rightPanelCollapsed?: boolean;
  onToggleRightPanel?: () => void;
  showDemoBadge?: boolean;
}

export const TopBar: React.FC<TopBarProps> = ({
  currentRoute,
  onNavigate,
  sessionTitle,
  sessionMeta,
  rightPanelCollapsed = false,
  onToggleRightPanel,
  showDemoBadge = false,
}) => {
  const isWorkspace = currentRoute === 'session';

  return (
    <header className="sticky top-0 z-30 bg-light-surface/75 backdrop-blur-md border-b border-light-outline">
      <div
        className={`${
          isWorkspace ? 'max-w-[1440px] px-4 md:px-6' : 'max-w-7xl px-4 md:px-8'
        } mx-auto h-16 flex items-center justify-between gap-4`}
      >
        <div className="flex items-center gap-6 md:gap-8 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-[8px] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="w-9 h-9 rounded-[12px] bg-gradient-to-br from-light-primary to-pink-500 text-light-on-primary inline-flex items-center justify-center shadow-[0_4px_14px_rgba(124,58,237,0.25)]">
              <Sparkles className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="font-[family-name:var(--font-headline)] text-[20px] leading-[28px] tracking-[-0.25px] font-semibold text-light-on-surface">
              ThinkCode
            </span>
          </button>

          {isWorkspace ? (
            <>
              <span
                className="hidden sm:inline-block h-5 w-px bg-light-outline shrink-0"
                aria-hidden="true"
              />
              <div className="hidden sm:flex items-center gap-2 min-w-0">
                <span className="font-[family-name:var(--font-title)] text-[16px] leading-[24px] font-semibold text-light-on-surface truncate max-w-[240px]">
                  {sessionTitle || 'Debugging Session'}
                </span>
                {sessionMeta && (
                  <span className="px-2.5 py-1 rounded-full bg-light-surface-variant text-light-on-surface-variant text-[13px] leading-[18px] font-medium whitespace-nowrap shrink-0">
                    {sessionMeta}
                  </span>
                )}
              </div>
            </>
          ) : (
            <nav aria-label="Primary" className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-current={currentRoute === 'home' ? 'page' : undefined}
                className={`px-3 md:px-4 py-2 rounded-full text-[14px] leading-[20px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === 'home'
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-variant'
                }`}
              >
                Home
              </button>
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                aria-current={currentRoute === 'sessions' ? 'page' : undefined}
                className={`px-3 md:px-4 py-2 rounded-full text-[14px] leading-[20px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === 'sessions'
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-variant'
                }`}
              >
                Sessions
              </button>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                aria-current={currentRoute === 'profile' ? 'page' : undefined}
                className={`px-3 md:px-4 py-2 rounded-full text-[14px] leading-[20px] font-medium transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === 'profile'
                    ? 'bg-light-primary-container text-light-on-primary-container'
                    : 'text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-variant'
                }`}
              >
                Profile
              </button>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          {(currentRoute === 'home' || isWorkspace) && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-primary-container text-light-on-primary-container text-[13px] leading-[18px] font-medium border border-light-outline whitespace-nowrap shrink-0">
              <ShieldCheck className="w-4 h-4 text-light-primary" aria-hidden="true" />
              <span>Strict Tutor Mode</span>
            </span>
          )}

          {currentRoute === 'profile' && showDemoBadge && (
            <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-warning-container text-on-warning-container text-[13px] leading-[18px] font-medium whitespace-nowrap shrink-0">
              Demo data
            </span>
          )}

          {isWorkspace && onToggleRightPanel && (
            <button
              type="button"
              onClick={onToggleRightPanel}
              aria-label={rightPanelCollapsed ? 'Show steps panel' : 'Hide steps panel'}
              title={rightPanelCollapsed ? 'Show steps panel' : 'Hide steps panel'}
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-[12px] bg-light-surface-variant text-light-on-surface-variant hover:bg-light-primary-container hover:text-light-primary transition-colors duration-200 cursor-pointer"
            >
              {rightPanelCollapsed ? (
                <PanelRightOpen className="w-4 h-4" aria-hidden="true" />
              ) : (
                <PanelRightClose className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}

          {isWorkspace && (
            <button
              type="button"
              onClick={() => onNavigate('sessions')}
              className="px-3 py-2 rounded-[12px] text-light-on-surface-variant hover:bg-light-surface-variant text-[13px] leading-[18px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <History className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Sessions</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Maya Kim learning profile"
            className="w-9 h-9 rounded-full bg-gradient-to-br from-light-primary to-pink-600 text-light-on-primary text-[13px] leading-[18px] font-medium inline-flex items-center justify-center shadow-sm hover:opacity-95 transition-opacity cursor-pointer shrink-0"
          >
            MK
          </button>
        </div>
      </div>
    </header>
  );
};
