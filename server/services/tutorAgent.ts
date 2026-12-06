import { z } from 'zod';
import {
  SessionBootstrapSchema,
  StudentEvaluationSchema,
  SummaryOutputSchema,
  TutorTurnOutputSchema,
} from '../schemas/zodSchemas.ts';
import { callOpenRouterJson } from './openrouter.ts';
import { decideNextHintLevel, UnderstandingState } from './hintEngine.ts';
import { checkStrictGuardrail, getSafeFallbackQuestion } from './guardrail.ts';

export async function analyzeSessionIntake(input: {
  code: string;
  problemDesc: string;
  errorMessage: string;
  experienceLevel: 'beginner' | 'intermediate';
  language: string;
}) {
  const systemPrompt = [
    'You are ThinkCode, a strict Socratic Python debugging tutor.',
    'Analyze the student code and return ONLY valid JSON matching the exact schema below.',
    'RULES:',
    '- NEVER reveal the corrected code or exact line edit in initialQuestion.',
    '- initialQuestion must be 1-2 warm sentences at Hint Level 1 (Observation), pointing the student to inspect a specific line or input.',
    '- Generate 3 executable Python assert statements in tests[] that check the user function (normal, edge, boundary). Each assertionCode runs right after the user code.',
    'JSON Schema:',
    '{',
    '  "title": "Short 2-4 word title",',
    '  "filename": "snake_case.py",',
    '  "concept": "Core Python concept (e.g. List Indexing, Conditionals, Dictionaries, For Loops, Edge Cases)",',
    '  "conceptExplanation": "1-2 sentence explanation of the core concept without spoiling the exact bug fix.",',
    '  "bugCategory": "Category (e.g. IndexError (Off-by-one), Loop Boundary Conditions, NoneType AttributeError, Dictionary KeyError)",',
    '  "shortError": "Short error label like IndexError or SyntaxError",',
    '  "diagnosis": {',
    '    "issue_category": "syntax | runtime | logic | boundary | indexing",',
    '    "suspected_line": 1,',
    '    "concept": "concise concept",',
    '    "explanation": "internal reasoning only, never shown to student",',
    '    "confidence": 0.9',
    '  },',
    '  "initialQuestion": "Level 1 Observation question (under 60 words)",',
    '  "tests": [{ "id": "t1", "name": "test_case_name", "description": "fn(x) == y", "assertionCode": "assert fn(x) == y" }]',
    '}',
  ].join('\n');

  const userPrompt = [
    `Experience Level: ${input.experienceLevel}`,
    `Language: ${input.language}`,
    `Problem Goal: ${input.problemDesc || 'Fix the bug so the code works as intended.'}`,
    `Reported Error: ${input.errorMessage || 'None provided'}`,
    `Code:\n\`\`\`python\n${input.code}\n\`\`\``,
  ].join('\n\n');

  const result = await callOpenRouterJson({
    systemPrompt,
    userPrompt,
    schema: SessionBootstrapSchema,
    temperature: 0.25,
    maxTokens: 900,
  });

  const guard = checkStrictGuardrail(result.initialQuestion, input.code, 1);
  if (!guard.safe) {
    result.initialQuestion = getSafeFallbackQuestion(
      1,
      result.concept,
      result.diagnosis.suspected_line
    );
  }

  return result;
}

export async function runTutorTurn(input: {
  code: string;
  problemDesc: string;
  errorMessage: string;
  experienceLevel: 'beginner' | 'intermediate';
  concept: string;
  messages: Array<{ role: 'tutor' | 'student'; text: string }>;
  studentMessage?: string;
  requestHint: boolean;
  currentHintLevel: number;
  consecutiveConfused: number;
  testResults: Array<{ name: string; status: string; output: string }>;
}) {
  // Step 1: Evaluate student's reply if present (and not pure hint click)
  let evaluation: { understanding: UnderstandingState; briefNote: string } = {
    understanding: 'partial',
    briefNote: input.requestHint ? 'Student requested hint' : 'Continuing session',
  };

  if (!input.requestHint && input.studentMessage?.trim()) {
    const evalPrompt = [
      `Goal: ${input.problemDesc}`,
      `Concept: ${input.concept}`,
      `Code:\n\`\`\`python\n${input.code}\n\`\`\``,
      `Recent messages:\n${input.messages
        .slice(-4)
        .map((m) => `${m.role}: ${m.text}`)
        .join('\n')}`,
      `Student's new reply: "${input.studentMessage}"`,
    ].join('\n\n');

    evaluation = await callOpenRouterJson({
      systemPrompt: [
        'Evaluate whether the student understands the debugging issue.',
        'Return ONLY JSON: {"understanding": "understood" | "partial" | "confused", "briefNote": "5-8 word summary"}',
      ].join('\n'),
      userPrompt: evalPrompt,
      schema: StudentEvaluationSchema,
      temperature: 0.1,
      maxTokens: 160,
    });
  }

  // Step 2: Deterministic rule-based hint engine
  const decision = decideNextHintLevel({
    currentLevel: input.currentHintLevel,
    requestHint: input.requestHint,
    studentMessage: input.studentMessage,
    evaluation: evaluation.understanding,
    consecutiveConfused: input.consecutiveConfused,
  });

  const levelDescriptions: Record<number, string> = {
    1: 'Level 1 (Observation): Ask the student to observe a specific line, symptom, or input.',
    2: 'Level 2 (Concept): Ask about or explain the underlying Python concept (e.g. 0-indexing, == vs =, .get()).',
    3: 'Level 3 (Targeted direction): Narrow down the exact expression or loop bound and ask what value it produces.',
    4: 'Level 4 (Worked micro-example): Show a tiny 2-line example using COMPLETELY DIFFERENT variable names (never student variables) and ask how it applies.',
  };

  // Step 3 & 4: Generate Turn + Guardrail loop (max 2 retries)
  const transcript = input.messages
    .slice(-10)
    .map((m) => `${m.role === 'tutor' ? 'Tutor' : 'Student'}: ${m.text}`)
    .join('\n');

  const testSummary = input.testResults
    .map((t) => `- ${t.name}: ${t.status} (${t.output})`)
    .join('\n');

  const baseSystemPrompt = [
    'You are ThinkCode, a Socratic debugging tutor for Python learners.',
    'STRICT MODE RULES:',
    '1. NEVER output corrected code, replacement lines, or the complete solution.',
    '2. Ask exactly ONE focused question OR give ONE hint per turn.',
    `3. Match this exact hint level: ${levelDescriptions[decision.nextLevel]}`,
    '4. Do NOT rewrite the student lines. Keep replies under 80 words. Warm, encouraging tone.',
    decision.answerRequested
      ? '5. The student asked for the answer or said they are stuck. Politely refuse to give the solution directly ("Strict Tutor Mode keeps the answer hidden so you build the skill!") and give the hint at the target level.'
      : '',
    'Return ONLY JSON matching:',
    '{"message": string, "hint_level": 1-4, "concept": string, "concept_explanation": string, "diagnosis_step": string}',
  ]
    .filter(Boolean)
    .join('\n');

  const baseUserPrompt = [
    `Experience Level: ${input.experienceLevel}`,
    `Goal: ${input.problemDesc}`,
    `Error: ${input.errorMessage || 'None'}`,
    `Core Concept: ${input.concept}`,
    `Current Code:\n\`\`\`python\n${input.code}\n\`\`\``,
    `Latest Test Results:\n${testSummary || 'Not run yet'}`,
    `Conversation:\n${transcript}`,
    input.requestHint
      ? `Student clicked "I'm stuck, give me a hint". Provide Level ${decision.nextLevel}.`
      : `Student replied: "${input.studentMessage || ''}". Evaluation: ${evaluation.understanding} (${evaluation.briefNote}).`,
  ].join('\n\n');

  let finalTurn: z.infer<typeof TutorTurnOutputSchema> | null = null;
  let guardrailWarning = '';
  let guardrailStatus = 'Strict Mode verified · 0 leaks';
  let retriesUsed = 0;

  for (let attempt = 0; attempt < 3; attempt++) {
    const generated = await callOpenRouterJson({
      systemPrompt: guardrailWarning
        ? `${baseSystemPrompt}\n\nCRITICAL GUARDRAIL VIOLATION ON PREVIOUS DRAFT: ${guardrailWarning}. Rewrite without ANY fixed code, without changing student variables, and without code replacement phrasing.`
        : baseSystemPrompt,
      userPrompt: baseUserPrompt,
      schema: TutorTurnOutputSchema,
      temperature: 0.35,
      maxTokens: 450,
    });

    const guard = checkStrictGuardrail(generated.message, input.code, decision.nextLevel);
    if (guard.safe) {
      finalTurn = generated;
      if (attempt > 0) {
        guardrailStatus = `Blocked draft leak & regenerated (${attempt}x)`;
      }
      break;
    }

    retriesUsed++;
    guardrailWarning = guard.reason || 'Draft leaked part of the solution.';
  }

  if (!finalTurn) {
    finalTurn = {
      message: getSafeFallbackQuestion(decision.nextLevel, input.concept),
      hint_level: decision.nextLevel,
      concept: input.concept,
      diagnosis_step: `Guided at Step ${decision.nextLevel}`,
    };
    guardrailStatus = 'Blocked leak · Used safe fallback';
  }

  return {
    reply: finalTurn.message,
    hintLevel: decision.nextLevel,
    consecutiveConfused: decision.nextConsecutiveConfused,
    evaluation: evaluation.understanding,
    evaluationNote: evaluation.briefNote,
    diagnosisStep: finalTurn.diagnosis_step || `Evaluated: ${evaluation.understanding}`,
    levelReason: decision.reason,
    guardrailStatus,
    retriesUsed,
    conceptTitle: finalTurn.concept || input.concept,
    conceptExplanation: finalTurn.concept_explanation,
    guardrailPassed: true,
  };
}

export async function generateSessionSummary(input: {
  title: string;
  filename: string;
  concept: string;
  messages: Array<{ role: 'tutor' | 'student'; text: string }>;
  attempts: number;
  hintsUsed: number;
}) {
  const transcript = input.messages
    .map((m) => `${m.role === 'tutor' ? 'Tutor' : 'Student'}: ${m.text}`)
    .join('\n');

  return callOpenRouterJson({
    systemPrompt: [
      'Summarize what the student practiced and one gentle thing to keep in mind next time.',
      'Do not overclaim full mastery from a single solved session.',
      'Return ONLY JSON: {"celebrationSubtitle": string, "practicedTags": string[], "stillTricky": string}',
    ].join('\n'),
    userPrompt: [
      `Session: ${input.title} (${input.filename})`,
      `Concept: ${input.concept}`,
      `Attempts: ${input.attempts}, Hints used: ${input.hintsUsed}/4`,
      `Transcript:\n${transcript}`,
    ].join('\n\n'),
    schema: SummaryOutputSchema,
    temperature: 0.3,
    maxTokens: 400,
  });
}
