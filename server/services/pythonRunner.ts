import { spawn } from 'child_process';

export interface TestCaseInput {
  id: string;
  name: string;
  description: string;
  assertionCode: string;
}

export interface PreviousResultInput {
  id: string;
  name: string;
  status: 'passed' | 'failed' | 'queued';
}

export interface PythonTestResult {
  id: string;
  name: string;
  description: string;
  status: 'passed' | 'failed' | 'queued';
  output: string;
}

export interface AttemptFeedback {
  summary: string;
  improved: string[];
  remaining: string[];
}

export interface PythonRunOutcome {
  results: PythonTestResult[];
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  syntaxError?: string;
  securityBlocked?: string;
  attemptFeedback: AttemptFeedback;
}

const RESTRICTED_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bimport\s+os\b|\bfrom\s+os\b/, label: 'import os' },
  { pattern: /\bimport\s+subprocess\b|\bfrom\s+subprocess\b/, label: 'import subprocess' },
  { pattern: /\bimport\s+socket\b|\bfrom\s+socket\b/, label: 'import socket' },
  { pattern: /\bimport\s+shutil\b|\bfrom\s+shutil\b/, label: 'import shutil' },
  { pattern: /\bimport\s+pathlib\b|\bfrom\s+pathlib\b/, label: 'import pathlib' },
  { pattern: /\bimport\s+ctypes\b|\bfrom\s+ctypes\b/, label: 'import ctypes' },
  { pattern: /\bimport\s+sys\b|\bfrom\s+sys\b/, label: 'import sys' },
  { pattern: /\bimport\s+importlib\b|\bfrom\s+importlib\b/, label: 'import importlib' },
  { pattern: /\bimport\s+urllib\b|\bfrom\s+urllib\b/, label: 'import urllib' },
  { pattern: /\bimport\s+requests\b|\bfrom\s+requests\b/, label: 'import requests' },
  { pattern: /\bopen\s*\(/, label: 'open()' },
  { pattern: /\b__import__\s*\(/, label: '__import__()' },
  { pattern: /\beval\s*\(/, label: 'eval()' },
  { pattern: /\bexec\s*\(/, label: 'exec()' },
  { pattern: /\bcompile\s*\(/, label: 'compile()' },
  { pattern: /__subclasses__/, label: '__subclasses__' },
];

export function validatePythonSafety(code: string): string | null {
  for (const rule of RESTRICTED_PATTERNS) {
    if (rule.pattern.test(code)) {
      return `SecurityError: '${rule.label}' is blocked in the ThinkCode sandbox.`;
    }
  }
  return null;
}

function buildAttemptFeedback(
  results: PythonTestResult[],
  previousResults?: PreviousResultInput[],
  blockedMsg?: string
): AttemptFeedback {
  if (blockedMsg) {
    return {
      summary: blockedMsg,
      improved: [],
      remaining: [blockedMsg],
    };
  }

  const passedNow = results.filter((r) => r.status === 'passed');
  const failedNow = results.filter((r) => r.status !== 'passed');

  const prevPassedSet = new Set(
    (previousResults || []).filter((r) => r.status === 'passed').map((r) => r.name)
  );
  const newlyPassed = passedNow
    .filter((r) => !prevPassedSet.has(r.name))
    .map((r) => r.name);

  if (passedNow.length === results.length && results.length > 0) {
    return {
      summary: `All ${results.length} tests passing!`,
      improved: newlyPassed.length > 0 ? newlyPassed : passedNow.map((r) => r.name),
      remaining: [],
    };
  }

  const prevCount = prevPassedSet.size;
  let summary = `${passedNow.length} of ${results.length} tests passing.`;
  if (previousResults && passedNow.length > prevCount) {
    summary = `Progress! ${passedNow.length} of ${results.length} passing (up from ${prevCount}).`;
  } else if (previousResults && passedNow.length < prevCount) {
    summary = `${passedNow.length} of ${results.length} passing (down from ${prevCount}) — check your recent edit.`;
  }

  return {
    summary,
    improved: newlyPassed,
    remaining: failedNow.map((r) => `${r.name}: ${r.output}`),
  };
}

export function runPythonTests(
  code: string,
  tests: TestCaseInput[],
  previousResults?: PreviousResultInput[]
): Promise<PythonRunOutcome> {
  const blocked = validatePythonSafety(code);
  if (blocked) {
    const results: PythonTestResult[] = tests.map((t, idx) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      status: idx === 0 ? 'failed' : 'queued',
      output: idx === 0 ? blocked : 'Blocked until unsafe code is removed',
    }));
    return Promise.resolve({
      results,
      allPassed: false,
      passedCount: 0,
      totalCount: tests.length,
      securityBlocked: blocked,
      attemptFeedback: buildAttemptFeedback(results, previousResults, blocked),
    });
  }

  return new Promise((resolve) => {
    const payload = JSON.stringify({ code, tests });
    const harness = `
import json, sys, traceback, io, contextlib

data = json.loads(sys.stdin.read())
user_code = data["code"]
tests = data["tests"]

results = []
ns = {}

try:
    compiled = compile(user_code, "solution.py", "exec")
except SyntaxError as e:
    err_msg = f"SyntaxError: {e.msg} on line {e.lineno}"
    for idx, t in enumerate(tests):
        results.append({
            "id": t["id"],
            "name": t["name"],
            "description": t["description"],
            "status": "failed" if idx == 0 else "queued",
            "output": err_msg if idx == 0 else "Queued after syntax fix"
        })
    print("___THINKCODE_JSON___" + json.dumps({
        "results": results,
        "allPassed": False,
        "passedCount": 0,
        "totalCount": len(tests),
        "syntaxError": err_msg
    }))
    sys.exit(0)

try:
    stdout_buf = io.StringIO()
    with contextlib.redirect_stdout(stdout_buf):
        exec(compiled, ns)
except Exception as e:
    err_msg = f"{type(e).__name__}: {e}"
    for idx, t in enumerate(tests):
        results.append({
            "id": t["id"],
            "name": t["name"],
            "description": t["description"],
            "status": "failed" if idx == 0 else "queued",
            "output": err_msg if idx == 0 else "Queued after runtime fix"
        })
    print("___THINKCODE_JSON___" + json.dumps({
        "results": results,
        "allPassed": False,
        "passedCount": 0,
        "totalCount": len(tests)
    }))
    sys.exit(0)

passed_count = 0
halted_on_error = False

for t in tests:
    if halted_on_error:
        results.append({
            "id": t["id"],
            "name": t["name"],
            "description": t["description"],
            "status": "queued",
            "output": "Queued after fix"
        })
        continue

    test_ns = dict(ns)
    try:
        t_stdout = io.StringIO()
        with contextlib.redirect_stdout(t_stdout):
            exec(t["assertionCode"], test_ns)
        results.append({
            "id": t["id"],
            "name": t["name"],
            "description": t["description"],
            "status": "passed",
            "output": t["description"]
        })
        passed_count += 1
    except AssertionError as e:
        msg = str(e).strip() or f"Assertion failed ({t['description']})"
        results.append({
            "id": t["id"],
            "name": t["name"],
            "description": t["description"],
            "status": "failed",
            "output": msg
        })
    except Exception as e:
        tb_lines = traceback.extract_tb(e.__traceback__)
        sol_line = None
        for frame in tb_lines:
            if frame.filename == "solution.py":
                sol_line = frame.lineno
        line_note = f" (line {sol_line})" if sol_line else ""
        results.append({
            "id": t["id"],
            "name": t["name"],
            "description": t["description"],
            "status": "failed",
            "output": f"{type(e).__name__}: {e}{line_note}"
        })
        halted_on_error = True

print("___THINKCODE_JSON___" + json.dumps({
    "results": results,
    "allPassed": passed_count == len(tests) and len(tests) > 0,
    "passedCount": passed_count,
    "totalCount": len(tests)
}))
`;

    const child = spawn('/usr/bin/python3', ['-I', '-c', harness], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        child.kill('SIGKILL');
        const results: PythonTestResult[] = tests.map((t, idx) => ({
          id: t.id,
          name: t.name,
          description: t.description,
          status: idx === 0 ? 'failed' : 'queued',
          output:
            idx === 0
              ? 'TimeoutError: Execution exceeded 2.5s (possible infinite loop)'
              : 'Queued after fix',
        }));
        resolve({
          results,
          allPassed: false,
          passedCount: 0,
          totalCount: tests.length,
          attemptFeedback: buildAttemptFeedback(results, previousResults),
        });
      }
    }, 2500);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('close', () => {
      clearTimeout(timer);
      if (settled) return;
      settled = true;

      const marker = '___THINKCODE_JSON___';
      const idx = stdout.lastIndexOf(marker);
      if (idx !== -1) {
        try {
          const parsed = JSON.parse(stdout.slice(idx + marker.length).trim()) as Omit<
            PythonRunOutcome,
            'attemptFeedback'
          >;
          resolve({
            ...parsed,
            attemptFeedback: buildAttemptFeedback(parsed.results, previousResults),
          });
          return;
        } catch {
          // fall through
        }
      }

      const fallbackErr = stderr.trim() || 'Runtime error executing Python snippet.';
      const results: PythonTestResult[] = tests.map((t, i) => ({
        id: t.id,
        name: t.name,
        description: t.description,
        status: i === 0 ? 'failed' : 'queued',
        output: i === 0 ? fallbackErr : 'Queued after fix',
      }));
      resolve({
        results,
        allPassed: false,
        passedCount: 0,
        totalCount: tests.length,
        attemptFeedback: buildAttemptFeedback(results, previousResults),
      });
    });

    child.stdin.write(payload);
    child.stdin.end();
  });
}
