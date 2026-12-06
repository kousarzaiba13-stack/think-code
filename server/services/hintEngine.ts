export type HintLevelNum = 1 | 2 | 3 | 4;
export type UnderstandingState = 'understood' | 'partial' | 'confused';

export interface HintDecision {
  nextLevel: HintLevelNum;
  nextConsecutiveConfused: number;
  reason: string;
  answerRequested: boolean;
}

const STUCK_OR_ANSWER_PATTERNS = [
  /\bgive\s+me\s+(the\s+)?(answer|solution|code|fix)\b/i,
  /\bjust\s+(fix|tell|show|give)\b/i,
  /\bwhat\s+is\s+the\s+(answer|fix|solution)\b/i,
  /\bi'?m\s+stuck\b/i,
  /\bi\s+don'?t\s+know\b/i,
  /\bidk\b/i,
  /\bhelp\s+me\b/i,
  /\bhint\b/i,
];

export function detectAnswerSeekingOrStuck(studentMessage?: string): boolean {
  if (!studentMessage) return false;
  return STUCK_OR_ANSWER_PATTERNS.some((re) => re.test(studentMessage));
}

export function decideNextHintLevel(input: {
  currentLevel: number;
  requestHint: boolean;
  studentMessage?: string;
  evaluation?: UnderstandingState;
  consecutiveConfused: number;
}): HintDecision {
  const clampedCurrent = Math.min(4, Math.max(1, input.currentLevel || 1)) as HintLevelNum;
  const answerRequested = detectAnswerSeekingOrStuck(input.studentMessage);

  // Rule 1: Explicit hint button or stuck/answer request escalates +1 (up to 4)
  if (input.requestHint || answerRequested) {
    const nextLevel = Math.min(4, clampedCurrent + 1) as HintLevelNum;
    const reason = answerRequested
      ? `Strict Mode refusal + escalate to Level ${nextLevel}`
      : nextLevel > clampedCurrent
      ? `Rule: Stuck requested → Level ${nextLevel}`
      : `Rule: Max Level 4 (Micro-example)`;
    return {
      nextLevel,
      nextConsecutiveConfused: input.consecutiveConfused,
      reason,
      answerRequested,
    };
  }

  // Rule 2: 2 consecutive confused responses escalate +1
  if (input.evaluation === 'confused') {
    const updatedConfused = input.consecutiveConfused + 1;
    if (updatedConfused >= 2) {
      const nextLevel = Math.min(4, clampedCurrent + 1) as HintLevelNum;
      return {
        nextLevel,
        nextConsecutiveConfused: 0,
        reason: `Rule: 2 confused replies → Level ${nextLevel}`,
        answerRequested: false,
      };
    }
    return {
      nextLevel: clampedCurrent,
      nextConsecutiveConfused: updatedConfused,
      reason: `Rule: Clarify at Level ${clampedCurrent}`,
      answerRequested: false,
    };
  }

  // Rule 3: Student understood -> keep current level & encourage code edit
  if (input.evaluation === 'understood') {
    return {
      nextLevel: clampedCurrent,
      nextConsecutiveConfused: 0,
      reason: `Rule: Understood → Ready to apply`,
      answerRequested: false,
    };
  }

  // Rule 4: Partial understanding -> maintain current level
  return {
    nextLevel: clampedCurrent,
    nextConsecutiveConfused: 0,
    reason: `Rule: Partial → Guide at Level ${clampedCurrent}`,
    answerRequested: false,
  };
}
