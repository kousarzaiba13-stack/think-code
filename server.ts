import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AnalyzeRequestSchema,
  RunCodeRequestSchema,
  SummaryRequestSchema,
  TutorTurnRequestSchema,
} from './server/schemas/zodSchemas.ts';
import { OpenRouterError } from './server/services/openrouter.ts';
import { runPythonTests } from './server/services/pythonRunner.ts';
import {
  analyzeSessionIntake,
  generateSessionSummary,
  runTutorTurn,
} from './server/services/tutorAgent.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

function sendApiError(res: express.Response, err: unknown, fallback: string) {
  if (err instanceof OpenRouterError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  const message = err instanceof Error ? err.message : fallback;
  res.status(500).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Run Python code against unit tests (sandboxed + dangerous call blocker)
  app.post('/api/code/run', async (req, res) => {
    const parsed = RunCodeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid run payload.' });
      return;
    }

    try {
      const outcome = await runPythonTests(
        parsed.data.code,
        parsed.data.tests,
        parsed.data.previousResults
      );
      res.json(outcome);
    } catch (err) {
      sendApiError(res, err, 'Failed to run Python tests.');
    }
  });

  // 2. Analyze a new debugging session via OpenRouter Gemma 4
  app.post('/api/session/analyze', async (req, res) => {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid session input.' });
      return;
    }

    try {
      const analysis = await analyzeSessionIntake(parsed.data);
      const initialTestOutcome =
        analysis.tests.length > 0
          ? await runPythonTests(parsed.data.code, analysis.tests)
          : null;

      res.json({
        analysis: {
          title: analysis.title,
          filename: analysis.filename,
          concept: analysis.concept,
          conceptExplanation: analysis.conceptExplanation,
          bugCategory: analysis.bugCategory,
          shortError: analysis.shortError,
          diagnosisSummary: `${analysis.diagnosis.issue_category} · line ${analysis.diagnosis.suspected_line} (${Math.round(analysis.diagnosis.confidence * 100)}% conf.)`,
          initialQuestion: analysis.initialQuestion,
          tests: analysis.tests,
        },
        initialTestOutcome,
      });
    } catch (err) {
      sendApiError(res, err, 'Failed to analyze session.');
    }
  });

  // 3. Multi-step Socratic Tutor Turn (Evaluate -> HintEngine -> Generate -> Guardrail)
  app.post('/api/tutor/respond', async (req, res) => {
    const parsed = TutorTurnRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid tutor request.' });
      return;
    }

    try {
      const turn = await runTutorTurn(parsed.data);
      res.json(turn);
    } catch (err) {
      sendApiError(res, err, 'Unable to reach tutor right now.');
    }
  });

  // 4. Generate personalized Session Summary
  app.post('/api/session/summary', async (req, res) => {
    const parsed = SummaryRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid summary request.' });
      return;
    }

    try {
      const summary = await generateSessionSummary(parsed.data);
      res.json(summary);
    } catch (err) {
      sendApiError(res, err, 'Failed to generate summary.');
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ThinkCode server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ThinkCode server:', err);
  process.exit(1);
});
