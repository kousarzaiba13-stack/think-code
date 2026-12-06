import { z } from 'zod';

export const AnalyzeRequestSchema = z.object({
  code: z.string().min(1, 'Python code is required.').max(20000),
  problemDesc: z.string().max(2000).optional().default(''),
  errorMessage: z.string().max(2000).optional().default(''),
  experienceLevel: z.enum(['beginner', 'intermediate']).optional().default('beginner'),
  language: z.string().max(64).optional().default('Python 3.12'),
});

export const DiagnosisSchema = z.object({
  issue_category: z.enum(['syntax', 'runtime', 'logic', 'boundary', 'indexing']),
  suspected_line: z.number().int().min(1).default(1),
  concept: z.string().min(1),
  explanation: z.string().min(1),
  confidence: z.number().min(0).max(1),
});

export const GeneratedTestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  assertionCode: z.string().min(1),
});

export const SessionBootstrapSchema = z.object({
  title: z.string().min(1),
  filename: z.string().min(1),
  concept: z.string().min(1),
  conceptExplanation: z.string().min(1),
  bugCategory: z.string().min(1),
  shortError: z.string().min(1),
  diagnosis: DiagnosisSchema,
  initialQuestion: z.string().min(1),
  tests: z.array(GeneratedTestSchema).min(1).max(4),
});

export const RunCodeRequestSchema = z.object({
  code: z.string().min(1).max(20000),
  tests: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        description: z.string(),
        assertionCode: z.string(),
      })
    )
    .min(1)
    .max(10),
  previousResults: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        status: z.enum(['passed', 'failed', 'queued']),
      })
    )
    .optional(),
});

export const TutorTurnRequestSchema = z.object({
  code: z.string().min(1).max(20000),
  problemDesc: z.string().max(2000).optional().default(''),
  errorMessage: z.string().max(2000).optional().default(''),
  experienceLevel: z.enum(['beginner', 'intermediate']).optional().default('beginner'),
  concept: z.string().max(200).optional().default('Python Debugging'),
  messages: z
    .array(
      z.object({
        role: z.enum(['tutor', 'student']),
        text: z.string(),
      })
    )
    .max(40)
    .default([]),
  studentMessage: z.string().max(2000).optional(),
  requestHint: z.boolean().optional().default(false),
  currentHintLevel: z.number().int().min(1).max(4).optional().default(1),
  consecutiveConfused: z.number().int().min(0).max(10).optional().default(0),
  testResults: z
    .array(
      z.object({
        name: z.string(),
        status: z.string(),
        output: z.string(),
      })
    )
    .optional()
    .default([]),
});

export const StudentEvaluationSchema = z.object({
  understanding: z.enum(['understood', 'partial', 'confused']),
  briefNote: z.string().min(1),
});

export const TutorTurnOutputSchema = z.object({
  message: z.string().min(1),
  hint_level: z.number().int().min(1).max(4),
  concept: z.string().min(1),
  concept_explanation: z.string().optional(),
  diagnosis_step: z.string().optional(),
});

export const SummaryRequestSchema = z.object({
  title: z.string().min(1),
  filename: z.string().min(1),
  concept: z.string().min(1),
  messages: z
    .array(
      z.object({
        role: z.enum(['tutor', 'student']),
        text: z.string(),
      })
    )
    .default([]),
  attempts: z.number().int().min(0),
  hintsUsed: z.number().int().min(0).max(4),
});

export const SummaryOutputSchema = z.object({
  celebrationSubtitle: z.string().min(1),
  practicedTags: z.array(z.string()).min(1).max(5),
  stillTricky: z.string().min(1),
});
