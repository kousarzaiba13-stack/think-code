export type ExperienceLevel = 'beginner' | 'intermediate';

export type SessionStatus = 'in-progress' | 'solved';

export type HintLevel = 1 | 2 | 3 | 4;

export type TestStatus = 'passed' | 'failed' | 'queued';

export interface TestCase {
  id: string;
  name: string;
  description: string;
  assertionCode: string;
  status: TestStatus;
  output: string;
}

export interface ChatMessage {
  id: string;
  role: 'tutor' | 'student';
  text: string;
  timestamp: number;
}

export interface RecommendedExercise {
  id: string;
  title: string;
  description: string;
  targetsError: string;
  level: ExperienceLevel;
  duration: string;
  filename: string;
  concept: string;
  conceptExplanation: string;
  bugCategory: string;
  shortError: string;
  problemDesc: string;
  starterCode: string;
  errorMessage: string;
  initialQuestion: string;
  diagnosisSummary: string;
  tests: TestCase[];
}

export interface DebugSession {
  id: string;
  title: string;
  filename: string;
  language: string;
  experienceLevel: ExperienceLevel;
  problemDesc: string;
  code: string;
  errorMessage: string;
  concept: string;
  conceptExplanation: string;
  bugCategory: string;
  shortError: string;
  dateLabel: string;
  createdAt: number;
  elapsedSeconds: number;
  attempts: number;
  hintsUsed: number;
  hintLevel: HintLevel;
  status: SessionStatus;
  diagnosisSummary: string;
  levelReason: string;
  consecutiveConfused?: number;
  guardrailStatus?: string;
  lastEvaluation?: 'understood' | 'partial' | 'confused';
  attemptFeedback?: {
    summary: string;
    improved: string[];
    remaining: string[];
  };
  messages: ChatMessage[];
  tests: TestCase[];
  practicedTags?: string[];
  stillTricky?: string;
  celebrationSubtitle?: string;
  nextExerciseId?: string;
}
