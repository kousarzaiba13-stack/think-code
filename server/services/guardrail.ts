export interface GuardrailResult {
  safe: boolean;
  reason?: string;
}

function extractIdentifiers(code: string): Set<string> {
  const tokens = code.match(/\b[a-zA-Z_][a-zA-Z0-9_]{2,}\b/g) || [];
  const pythonKeywords = new Set([
    'def',
    'for',
    'return',
    'if',
    'else',
    'elif',
    'not',
    'and',
    'or',
    'in',
    'range',
    'len',
    'None',
    'True',
    'False',
    'print',
    'while',
    'try',
    'except',
  ]);
  return new Set(tokens.filter((t) => !pythonKeywords.has(t)));
}

export function checkStrictGuardrail(
  tutorMessage: string,
  studentCode: string,
  hintLevel: number
): GuardrailResult {
  const msg = tutorMessage.trim();
  const studentIds = extractIdentifiers(studentCode);

  // 1. Block fenced multi-line code blocks that mirror the student's identifiers
  const codeBlockMatches = msg.match(/```[\s\S]*?```/g) || [];
  for (const block of codeBlockMatches) {
    if (hintLevel < 4) {
      return {
        safe: false,
        reason: 'Blocked fenced code block below Level 4.',
      };
    }
    const blockIds = extractIdentifiers(block);
    let overlap = 0;
    for (const id of blockIds) {
      if (studentIds.has(id)) overlap++;
    }
    if (overlap > 0) {
      return {
        safe: false,
        reason: 'Blocked Level 4 micro-example using student code identifiers.',
      };
    }
  }

  // 2. Block explicit fixed-code directive phrases
  const directSolutionPatterns = [
    /change\s+`?[^`\n]+`?\s+to\s+`?[^`\n]+`?/i,
    /replace\s+`?[^`\n]+`?\s+with\s+`?[^`\n]+`?/i,
    /here(?:'s| is)\s+the\s+(?:fixed|corrected|updated)\s+code/i,
    /you\s+should\s+write\s*:\s*`[^`]+`/i,
  ];
  for (const re of directSolutionPatterns) {
    if (re.test(msg)) {
      return {
        safe: false,
        reason: 'Blocked direct code-replacement phrasing.',
      };
    }
  }

  // 3. Detect if the tutor literally pasted a fixed variant of a buggy student line
  const studentLines = studentCode
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 6);

  for (const line of studentLines) {
    // Common off-by-one fix leak: student had `range(len(x) + 1)` and tutor wrote `range(len(x))`
    const plusOneMatch = line.match(/range\s*\(\s*len\s*\(\s*([a-zA-Z_]\w*)\s*\)\s*\+\s*1\s*\)/);
    if (plusOneMatch) {
      const varName = plusOneMatch[1];
      const fixedPattern = new RegExp(`range\\s*\\(\\s*len\\s*\\(\\s*${varName}\\s*\\)\\s*\\)`);
      if (fixedPattern.test(msg)) {
        return {
          safe: false,
          reason: 'Blocked literal corrected range(len(...)) expression.',
        };
      }
    }

    // Assignment inside if leak: student had `if ... = ...:` and tutor wrote `if ... == ...:`
    if (/^if\b.*[^=!<>]=[^=]/.test(line)) {
      const fixedIf = line.replace(/([^=!<>])=([^=])/, '$1==$2').replace(/:$/, '');
      if (msg.includes(fixedIf)) {
        return {
          safe: false,
          reason: 'Blocked literal corrected if-condition.',
        };
      }
    }

    // Dict KeyError leak: student had `d[k] += 1` and tutor wrote `d.get(k, 0) + 1`
    const dictIncMatch = line.match(/^([a-zA-Z_]\w*)\[([a-zA-Z_]\w*)\]\s*\+=\s*1/);
    if (dictIncMatch) {
      const dictName = dictIncMatch[1];
      const keyName = dictIncMatch[2];
      if (msg.includes(`${dictName}.get(${keyName}`)) {
        return {
          safe: false,
          reason: 'Blocked literal dict.get(...) replacement on student variables.',
        };
      }
    }
  }

  return { safe: true };
}

export function getSafeFallbackQuestion(
  hintLevel: number,
  concept: string,
  suspectedLine?: number
): string {
  const lineText = suspectedLine ? `around line ${suspectedLine}` : 'in your code';
  switch (hintLevel) {
    case 1:
      return `Take a close look ${lineText}: what exact value does each variable hold right before the test fails?`;
    case 2:
      return `Think about how Python handles ${concept}. What assumption might your code be making on that line?`;
    case 3:
      return `Focus on the condition or boundary ${lineText} — if you trace a tiny 2-item input by hand, which step goes too far or misses a case?`;
    case 4:
    default:
      return `Consider a tiny example: \`items = ["a", "b"]\` has length 2, so its valid indices are \`0\` and \`1\`. How does that boundary compare to your loop or lookup ${lineText}?`;
  }
}
