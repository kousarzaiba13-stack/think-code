# ThinkCode: Socratic Debugging Tutor
**Genesis2026 Hackathon | Project 4 | 48-hour MVP**

---

## 1. Project kya hai? (Overview)

ThinkCode ek AI programming tutor hai jo student ko **corrected code nahi deta**. Iske badle wo:
- student ka code aur error samajhta hai
- **ek time pe ek hi focused question** puchta hai
- hint ki strength tabhi badhata hai jab student atak jaye
- student ka revised code run karke check karta hai
- end me session summary + ek practice exercise deta hai

**Problem:** Students ChatGPT jaise tools se code fix karwa lete hain, but error samajhte nahi. Debugging skill nahi banti.

**Solution:** Answer dene ki jagah *sochna sikhao*.

### Example (brief se)
```
Student code: for i in range(len(numbers)): print(numbers[i+1])
Tutor:   Ek list me 4 elements hain, last valid index kya hoga?
Student: 3
Tutor:   Jab i = 3 hota hai, i+1 kitna hoga? Kya hoga tab?
```
Tutor kabhi "yeh lo fixed loop" nahi bolta.

---

## 2. Judging ke hisaab se priorities

| Criterion | Weight | Hum kya karenge |
|---|---|---|
| Problem understanding | 15% | Clear problem statement + demo pe "ChatGPT vs ThinkCode" comparison |
| Agentic workflow & decision-making | 25% | Multi-step agent: analyze, diagnose, choose hint level, evaluate answer, run tests |
| Working end-to-end functionality | 25% | Code paste -> dialogue -> revised attempt -> summary, sab chalna chahiye |
| Innovation & usefulness | 15% | Hint ladder + learning profile + strict mode guard |
| UX & clarity | 10% | Clean pink-purple UI (Design.md dekho) |
| Demo & explanation | 10% | 3-5 min demo script (neeche diya hai) |

**Rule yaad rakho:** LLM sirf ek component hai. Sirf chatbot nahi banana. Steps, tools, state, DB sab dikhana hai.

---

## 3. 48-hour MVP scope (minimum deliverable)

- [ ] Sirf **Python** support
- [ ] Code + error text accept karna
- [ ] Likely issue identify karna + progressive questions
- [ ] **Kam se kam 3 hint levels**, bina corrected code reveal kiye
- [ ] Student revised attempt submit kare
- [ ] Session summary: concept + 1 follow-up exercise

**Scope discipline:** Pehle core flow poora karo. Learning profile charts, multiple languages, auth fancy features baad me.

---

## 4. Tech Stack

| Layer | Choice | Kyun |
|---|---|---|
| Frontend | **React + Vite** | Fast setup, hot reload |
| Styling | **Tailwind CSS** (+ shadcn/ui optional) | Design.md ke tokens easily map hote hain |
| Code editor | **Monaco Editor** (`@monaco-editor/react`) | VS Code jaisa feel, syntax highlight |
| Routing | React Router | Pages: Home, Session, Summary, Profile |
| State/data | TanStack Query + useState | Simple API calls |
| Backend | **Node.js + Express** | Simple, API key server pe safe |
| Database | **MySQL** (MySQL Workbench) | Tables already bane hain |
| AI layer | **Claude API** (backend se call) | Structured JSON output, strong reasoning |
| Validation | **Zod** | AI output save karne se pehle validate |
| Code execution | **Pyodide** (browser me Python, Web Worker) | Server pe untrusted code nahi chalega, isolated, timeout laga sakte hain |
| Auth | Simple JWT (ya demo user) | MVP me minimal |
| Deploy | Vercel (frontend) + Render/Railway (backend) | Free tier chalega |

> **Security rule:** API key sirf backend `.env` me. Frontend se kabhi direct AI call nahi.

---

## 5. Architecture

```
React App (Vite)
  |- Monaco Editor, Chat panel, Hint ladder UI
  |- Pyodide Web Worker (runs student code safely in browser)
        |
        | REST (JSON)
        v
Express Backend
  |- /api/sessions  /api/turn  /api/attempt  /api/summary
  |- Agent Orchestrator (step-by-step logic)
  |- Guardrail (strict mode answer-leak checker)
  |- Zod validation
        |                       |
        v                       v
   MySQL DB                Claude API
```

### AI layer kahan hai?
Sirf **backend ke andar** `services/tutorAgent.js`. Frontend sirf backend ko call karta hai.

---

## 6. Agent workflow (yahi 25% score deta hai)

Har student turn pe backend ye steps chalata hai, aur UI me "Agent steps" panel me dikhate hain:

1. **Intake**: language, level, code, error text, problem context save.
2. **Diagnose** (LLM call 1): issue category (syntax / runtime / logic / boundary / indexing), suspected line, concept, confidence. Output **structured JSON**.
3. **Decide hint level** (normal code, LLM nahi): rules se hint level 1-4 choose.
   - Naya session -> Level 1
   - Student ne "stuck / help / hint" bola ya 2 galat jawab -> level +1
   - Sahi jawab -> level same ya kam
4. **Generate turn** (LLM call 2): sirf ek question ya ek hint, level ke hisaab se.
5. **Guardrail check** (code): strict mode me output scan karo. Agar corrected code ya full solution lag raha hai -> reject, regenerate (max 2 retries), warna safe fallback question.
6. **Evaluate student answer** (LLM call 3): understood / partial / confused.
7. **Run attempt** (Pyodide): student ka revised code run, test cases pass/fail.
8. **Feedback**: kya improve hua, kya abhi bhi galat.
9. **Summary**: concepts, attempts count, hints used, mistake pattern, 1 recommended exercise.

### Hint ladder
| Level | Type | Example |
|---|---|---|
| 1 | Observation | "Output dhyan se dekho, kaunsi line fail ho rahi hai?" |
| 2 | Concept | "Lists me indexing 0 se start hoti hai. Last index kya hoga?" |
| 3 | Targeted direction | "Loop ke andar `i+1` pe focus karo. Jab i last value ho tab?" |
| 4 | Worked micro-example | Alag chhote example pe same concept dikhao, **student ka code nahi** |

### Strict mode guardrail (simple but effective)
- Response me triple-backtick code block ho aur student ke code se milta-julta ho -> block
- Regex/diff check: output ki koi line student ke code ki "fixed version" jaisi ho -> block
- System prompt me clear rule + guardrail dono (double protection)

---

## 7. Database (MySQL, 6 tables)

| Table | Important columns |
|---|---|
| `users` | id, name, email, level, preferred_language, created_at |
| `exercises` | id, title, concept, difficulty, starter_code, test_cases (JSON) |
| `sessions` | id, user_id, language, code_snapshot, error_text, problem_context, diagnosis (JSON), current_hint_level, started_at, completed_at |
| `messages` | id, session_id, role (tutor/student), content, hint_level, evaluation, created_at |
| `attempts` | id, session_id, code_snapshot, test_result, execution_status, created_at |
| `mistakes` | id, user_id, concept, mistake_pattern, count, progress, recommended_exercise_id, updated_at |

Relations: users 1-N sessions, sessions 1-N messages, sessions 1-N attempts, users 1-N mistakes.

---

## 8. Folder structure

```
thinkcode/
|- client/                  (React + Vite)
|  |- src/
|  |  |- pages/       Home.jsx, Session.jsx, Summary.jsx, Profile.jsx
|  |  |- components/  CodeEditor.jsx, ChatPanel.jsx, HintLadder.jsx,
|  |  |               AgentSteps.jsx, TestResults.jsx, Sidebar.jsx
|  |  |- workers/     pyodideWorker.js
|  |  |- lib/         api.js
|  |  |- App.jsx, main.jsx, index.css
|- server/                  (Node + Express)
|  |- src/
|  |  |- routes/      sessions.js, turn.js, attempts.js, summary.js
|  |  |- services/    tutorAgent.js, hintEngine.js, guardrail.js, claude.js
|  |  |- db/          pool.js, schema.sql, seed.sql
|  |  |- schemas/     zodSchemas.js
|  |  |- index.js
|  |- .env            (ANTHROPIC_API_KEY, DB_*, PORT)
|- README.md
```

---

## 9. API endpoints

| Method | Route | Kaam |
|---|---|---|
| POST | `/api/sessions` | Naya session: language, level, code, error -> diagnosis + first question |
| POST | `/api/sessions/:id/turn` | Student answer ya "I'm stuck" -> next question/hint |
| POST | `/api/sessions/:id/attempt` | Revised code + test result save, feedback |
| GET | `/api/sessions/:id/summary` | Summary + practice exercise |
| GET | `/api/users/:id/profile` | Learning profile (mistakes, concepts) |

---

## 10. Implementation plan (hour by hour)

### Phase 0: Setup (Hour 0-3)
- [ ] Vite React app + Tailwind + Router
- [ ] Express server + MySQL connection test
- [ ] `.env`, `.gitignore`, GitHub repo
- [ ] Design tokens Tailwind config me daalo (Design.md se)

### Phase 1: Backend core (Hour 3-14)
- [ ] `claude.js` wrapper (retry + timeout)
- [ ] Diagnosis prompt + Zod schema
- [ ] `hintEngine.js` (level decide karne ka rule-based code)
- [ ] `tutorAgent.js`: diagnose -> level -> generate -> guardrail
- [ ] `guardrail.js`
- [ ] Routes: create session, turn
- [ ] Postman/Thunder Client se test, **3 demo bugs** ke saath (index error, off-by-one, missing colon/NameError)

### Phase 2: Frontend core (Hour 14-26)
- [ ] Home / New Session form (language, level, code editor, error text)
- [ ] Session page: editor (left) + chat/hint panel (right)
- [ ] Hint ladder indicator (4 steps)
- [ ] "I'm stuck, give hint" button
- [ ] Loading, empty, error, success states

### Phase 3: Code execution + attempts (Hour 26-34)
- [ ] Pyodide worker with 5s timeout
- [ ] Block dangerous stuff (`import os, subprocess, socket`, `open(`, etc.) before run
- [ ] Test cases compare, TestResults UI
- [ ] Attempt save + feedback "kya improve hua / kya baaki hai"

### Phase 4: Summary + profile (Hour 34-40)
- [ ] Summary page: concept, attempts, hints used, follow-up exercise
- [ ] Mistakes table update
- [ ] Simple profile page (top recurring mistakes)
- [ ] **Mastery claim mat karo** bina evidence (rubric rule)

### Phase 5: Polish + submission (Hour 40-48)
- [ ] Agent steps panel (observable steps, judges ko pasand)
- [ ] Sample data ko "Demo data" label
- [ ] README (setup, env vars, limitations, cost estimate)
- [ ] Architecture diagram + ERD
- [ ] Deploy + demo video

---

## 11. Core prompts (starting point)

### System prompt (tutor)
```
You are ThinkCode, a Socratic debugging tutor for beginner programmers.
RULES:
1. NEVER output corrected code or a complete solution. This is strict mode.
2. Ask exactly ONE focused question OR give exactly ONE hint per turn.
3. Match the hint level given: 1 observation, 2 concept, 3 targeted direction,
   4 worked micro-example on DIFFERENT code.
4. Do not mention the exact fix. Do not rewrite the student's lines.
5. Keep replies under 80 words. Friendly, encouraging tone.
Return ONLY JSON: {"message": string, "hint_level": 1-4, "concept": string}
```

### Diagnosis prompt output
```json
{
  "issue_category": "indexing",
  "suspected_line": 2,
  "concept": "list index out of range",
  "explanation": "internal only, never shown to student",
  "confidence": 0.9
}
```
`explanation` student ko dikhana nahi hai, sirf tutor ke internal context ke liye.

---

## 12. Demo script (3-5 min)

1. **(30s)** Problem: "Students AI se code fix karwate hain, seekhte nahi."
2. **(30s)** Same buggy code pe normal AI answer dikhao vs ThinkCode.
3. **(90s)** Live: code paste -> diagnosis -> Q1 -> student answer -> hint level rise -> student khud bug dhundhe.
4. **(45s)** Revised attempt run -> tests pass -> feedback.
5. **(30s)** Summary + recommended exercise.
6. **(30s)** **Strict mode proof**: "give me the answer" bolo, tutor refuse karke hint de.
7. **(30s)** Architecture: agent steps, guardrail, sandbox, DB, human-in-loop.

---

## 13. Acceptance checklist (submit se pehle)

- [ ] Strict mode me demo cases pe full solution reveal nahi hota
- [ ] Har turn me 1 question ya 1 hint
- [ ] Hint level sirf stuck/help pe badhta hai
- [ ] Revised attempt original issue ke against feedback deta hai
- [ ] Unsafe code run nahi hota
- [ ] Summary real interaction dikhati hai
- [ ] Validation, loading, empty, error, success states
- [ ] API keys server pe, README complete
- [ ] Architecture diagram + ERD + demo video

---

## 14. Known limitations (README me likhna)

- Sirf Python supported
- Pyodide first load ~ few seconds
- AI diagnosis kabhi galat ho sakta hai (confidence dikhate hain)
- Guardrail 100% perfect nahi, demo cases pe tested
- Sample data synthetic hai aur labelled hai

## 15. Estimated cost
Har turn me ~2-3 LLM calls (chhote prompts). Demo scale pe kuch dollars se kam. Production me hint caching aur chhota model use kar sakte hain.
