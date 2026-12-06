import { DebugSession, RecommendedExercise } from '../types';

export interface SampleBugPreset {
  id: string;
  label: string;
  problemDesc: string;
  code: string;
  errorMessage: string;
  filename: string;
  title: string;
  concept: string;
  conceptExplanation: string;
  bugCategory: string;
  shortError: string;
  diagnosisSummary: string;
  initialQuestion: string;
  tests: Array<{
    id: string;
    name: string;
    description: string;
    assertionCode: string;
  }>;
}

export const SAMPLE_BUG_PRESETS: SampleBugPreset[] = [
  {
    id: 'preset-find-max',
    label: 'Find Maximum Value',
    title: 'Find Maximum Value',
    filename: 'find_max.py',
    problemDesc: 'Find and return the largest number in a list of integers.',
    code: `def find_max(nums):
    if not nums:
        return None
    best = nums[0]
    for i in range(len(nums) + 1):
        if nums[i] > best:
            best = nums[i]
    return best`,
    errorMessage: 'IndexError: list index out of range on line 6',
    concept: 'List Indexing',
    conceptExplanation:
      'Python lists are zero-indexed. A list of length N has valid indices from 0 through N - 1.',
    bugCategory: 'IndexError (Off-by-one)',
    shortError: 'IndexError',
    diagnosisSummary: 'Detected IndexError on line 6',
    initialQuestion:
      'Look at line 5: when `nums` has 4 items, what is the last valid index?',
    tests: [
      {
        id: 't1',
        name: 'test_empty_list',
        description: 'find_max([]) == None',
        assertionCode: 'assert find_max([]) is None, f"Expected None, got {find_max([])}"',
      },
      {
        id: 't2',
        name: 'test_basic_list',
        description: 'find_max([3, 9, 2, 7]) == 9',
        assertionCode: 'assert find_max([3, 9, 2, 7]) == 9, f"Expected 9, got {find_max([3, 9, 2, 7])}"',
      },
      {
        id: 't3',
        name: 'test_negative_numbers',
        description: 'find_max([-10, -3, -25]) == -3',
        assertionCode: 'assert find_max([-10, -3, -25]) == -3, f"Expected -3, got {find_max([-10, -3, -25])}"',
      },
    ],
  },
  {
    id: 'preset-count-evens',
    label: 'Count Even Numbers',
    title: 'Count Even Numbers',
    filename: 'evens.py',
    problemDesc: 'Count how many even numbers are in a list.',
    code: `def count_evens(nums):
    total = 0
    for n in nums:
        if n % 2 = 0:
            total += 1
    return total`,
    errorMessage: 'SyntaxError: invalid syntax on line 4',
    concept: 'Conditionals',
    conceptExplanation:
      'In Python, a single `=` assigns a value to a variable, while `==` compares two values for equality.',
    bugCategory: 'Loop Boundary Conditions',
    shortError: 'SyntaxError',
    diagnosisSummary: 'Detected SyntaxError on line 4',
    initialQuestion:
      'Take a close look at the `if` condition on line 4. Are you assigning a value to `n % 2`, or comparing it to `0`?',
    tests: [
      {
        id: 'e1',
        name: 'test_mixed_numbers',
        description: 'count_evens([1, 2, 3, 4, 6]) == 3',
        assertionCode: 'assert count_evens([1, 2, 3, 4, 6]) == 3',
      },
      {
        id: 'e2',
        name: 'test_no_evens',
        description: 'count_evens([1, 3, 5]) == 0',
        assertionCode: 'assert count_evens([1, 3, 5]) == 0',
      },
      {
        id: 'e3',
        name: 'test_empty_list',
        description: 'count_evens([]) == 0',
        assertionCode: 'assert count_evens([]) == 0',
      },
    ],
  },
  {
    id: 'preset-word-freq',
    label: 'Word Frequency Counter',
    title: 'Word Frequency Counter',
    filename: 'word_freq.py',
    problemDesc: 'Count how many times each word appears in a list of words.',
    code: `def word_frequency(words):
    counts = {}
    for word in words:
        counts[word] += 1
    return counts`,
    errorMessage: 'KeyError on line 4 when seeing a new word',
    concept: 'Dictionaries',
    conceptExplanation:
      'Accessing `counts[key]` directly raises a `KeyError` if `key` is not in the dictionary yet. Using `.get(key, 0)` supplies a safe default.',
    bugCategory: 'Dictionary KeyError',
    shortError: 'KeyError',
    diagnosisSummary: 'Detected KeyError on line 4',
    initialQuestion:
      'On the very first time the loop sees `"apple"`, is `"apple"` already a key inside `counts`? What happens when Python evaluates `counts[word] + 1`?',
    tests: [
      {
        id: 'w1',
        name: 'test_repeated_words',
        description: 'word_frequency(["a", "b", "a"]) == {"a": 2, "b": 1}',
        assertionCode: 'assert word_frequency(["a", "b", "a"]) == {"a": 2, "b": 1}',
      },
      {
        id: 'w2',
        name: 'test_single_word',
        description: 'word_frequency(["hello"]) == {"hello": 1}',
        assertionCode: 'assert word_frequency(["hello"]) == {"hello": 1}',
      },
      {
        id: 'w3',
        name: 'test_empty_list',
        description: 'word_frequency([]) == {}',
        assertionCode: 'assert word_frequency([]) == {}',
      },
    ],
  },
];

export const RECOMMENDED_EXERCISES: RecommendedExercise[] = [
  {
    id: 'ex-dict-get',
    title: 'Safe Dictionary Lookups with .get()',
    description: 'Count word frequencies cleanly without triggering a KeyError on unseen keys.',
    targetsError: 'Targets KeyError',
    level: 'beginner',
    duration: '~5 min',
    filename: 'word_freq.py',
    concept: 'Dictionaries',
    conceptExplanation:
      'Using `dict.get(key, default)` safely returns `default` when `key` is missing instead of raising a `KeyError`.',
    bugCategory: 'Dictionary KeyError',
    shortError: 'KeyError',
    problemDesc: 'Count how many times each word appears in a list of words.',
    starterCode: `def word_frequency(words):
    counts = {}
    for word in words:
        counts[word] += 1
    return counts`,
    errorMessage: "KeyError: 'python' on line 4",
    diagnosisSummary: 'Detected KeyError on line 4',
    initialQuestion:
      'Before `counts[word] += 1` can add `1`, Python needs to read the current value of `counts[word]`. What happens on the first appearance of a word?',
    tests: [
      {
        id: 'ex1',
        name: 'test_basic_counts',
        description: 'word_frequency(["python", "code", "python"]) == {"python": 2, "code": 1}',
        assertionCode: 'assert word_frequency(["python", "code", "python"]) == {"python": 2, "code": 1}',
        status: 'failed',
        output: "KeyError: 'python' (line 4)",
      },
      {
        id: 'ex2',
        name: 'test_unique_words',
        description: 'word_frequency(["one", "two"]) == {"one": 1, "two": 1}',
        assertionCode: 'assert word_frequency(["one", "two"]) == {"one": 1, "two": 1}',
        status: 'queued',
        output: 'Queued after fix',
      },
      {
        id: 'ex3',
        name: 'test_empty_words',
        description: 'word_frequency([]) == {}',
        assertionCode: 'assert word_frequency([]) == {}',
        status: 'queued',
        output: 'Queued after fix',
      },
    ],
  },
  {
    id: 'ex-loop-bounds',
    title: 'Off-by-One Loop Bounds',
    description: 'Spot and fix a subtle loop boundary bug in a pair-sum function.',
    targetsError: 'Targets IndexError',
    level: 'beginner',
    duration: '~6 min',
    filename: 'adjacent_sums.py',
    concept: 'List Indexing',
    conceptExplanation:
      'When reading `nums[i]` and `nums[i + 1]` inside a loop, `i + 1` must stay below `len(nums)`, so `i` stops at `len(nums) - 2`.',
    bugCategory: 'IndexError (Off-by-one)',
    shortError: 'IndexError',
    problemDesc: 'Return a list containing the sum of each pair of adjacent numbers.',
    starterCode: `def adjacent_sums(nums):
    sums = []
    for i in range(len(nums)):
        sums.append(nums[i] + nums[i + 1])
    return sums`,
    errorMessage: 'IndexError: list index out of range on line 4',
    diagnosisSummary: 'Detected IndexError on line 4',
    initialQuestion:
      'Suppose `nums` has 3 numbers (indices 0, 1, 2). When `i` reaches the last index `2`, what index does `nums[i + 1]` try to read?',
    tests: [
      {
        id: 'lb1',
        name: 'test_three_items',
        description: 'adjacent_sums([1, 2, 3]) == [3, 5]',
        assertionCode: 'assert adjacent_sums([1, 2, 3]) == [3, 5]',
        status: 'failed',
        output: 'IndexError: list index out of range (line 4)',
      },
      {
        id: 'lb2',
        name: 'test_two_items',
        description: 'adjacent_sums([4, 6]) == [10]',
        assertionCode: 'assert adjacent_sums([4, 6]) == [10]',
        status: 'queued',
        output: 'Queued after fix',
      },
      {
        id: 'lb3',
        name: 'test_single_item',
        description: 'adjacent_sums([9]) == []',
        assertionCode: 'assert adjacent_sums([9]) == []',
        status: 'queued',
        output: 'Queued after fix',
      },
    ],
  },
];

export const INITIAL_SEED_SESSIONS: DebugSession[] = [
  {
    id: 'session-find-max',
    title: 'Find Maximum Value',
    filename: 'find_max.py',
    language: 'Python 3.12',
    experienceLevel: 'beginner',
    problemDesc: 'Find and return the largest number in a list of integers.',
    code: `def find_max(nums):
    if not nums:
        return None
    best = nums[0]
    for i in range(len(nums) + 1):
        if nums[i] > best:
            best = nums[i]
    return best`,
    errorMessage: 'IndexError: list index out of range on line 6',
    concept: 'List Indexing',
    conceptExplanation:
      'Python lists are zero-indexed. A list of length N has valid indices from 0 through N - 1.',
    bugCategory: 'IndexError (Off-by-one)',
    shortError: 'IndexError',
    dateLabel: 'Dec 5, 2026',
    createdAt: new Date('2026-12-05T18:00:00Z').getTime(),
    elapsedSeconds: 258,
    attempts: 3,
    hintsUsed: 1,
    hintLevel: 2,
    status: 'in-progress',
    diagnosisSummary: 'Detected IndexError on line 6',
    levelReason: 'Selected Step 2: Concept',
    messages: [
      {
        id: 'm1',
        role: 'tutor',
        text: 'Look at line 5: when `nums` has 4 items, what is the last valid index?',
        timestamp: new Date('2026-12-05T18:01:00Z').getTime(),
      },
      {
        id: 'm2',
        role: 'student',
        text: 'Is it 4?',
        timestamp: new Date('2026-12-05T18:02:00Z').getTime(),
      },
      {
        id: 'm3',
        role: 'tutor',
        text: 'Almost there! Remember Python starts counting at 0. If there are 4 items, what are the four indices?',
        timestamp: new Date('2026-12-05T18:02:30Z').getTime(),
      },
    ],
    tests: [
      {
        id: 't1',
        name: 'test_empty_list',
        description: 'find_max([]) == None',
        assertionCode: 'assert find_max([]) is None, f"Expected None, got {find_max([])}"',
        status: 'passed',
        output: 'find_max([]) == None',
      },
      {
        id: 't2',
        name: 'test_basic_list',
        description: 'find_max([3, 9, 2, 7]) == 9',
        assertionCode: 'assert find_max([3, 9, 2, 7]) == 9, f"Expected 9, got {find_max([3, 9, 2, 7])}"',
        status: 'failed',
        output: 'IndexError: list index out of range (line 6)',
      },
      {
        id: 't3',
        name: 'test_negative_numbers',
        description: 'find_max([-10, -3, -25]) == -3',
        assertionCode: 'assert find_max([-10, -3, -25]) == -3, f"Expected -3, got {find_max([-10, -3, -25])}"',
        status: 'queued',
        output: 'Queued after fix',
      },
    ],
    nextExerciseId: 'ex-loop-bounds',
  },
  {
    id: 'session-evens',
    title: 'Count Even Numbers',
    filename: 'evens.py',
    language: 'Python 3.12',
    experienceLevel: 'beginner',
    problemDesc: 'Count how many even numbers are in a list.',
    code: `def count_evens(nums):
    total = 0
    for n in nums:
        if n % 2 == 0:
            total += 1
    return total`,
    errorMessage: 'SyntaxError: invalid syntax on line 4',
    concept: 'Conditionals',
    conceptExplanation:
      'In Python, `=` performs assignment while `==` tests whether two values are equal.',
    bugCategory: 'Loop Boundary Conditions',
    shortError: 'SyntaxError',
    dateLabel: 'Dec 3, 2026',
    createdAt: new Date('2026-12-03T15:00:00Z').getTime(),
    elapsedSeconds: 194,
    attempts: 2,
    hintsUsed: 1,
    hintLevel: 1,
    status: 'solved',
    diagnosisSummary: 'Detected SyntaxError on line 4',
    levelReason: 'Selected Step 1: Observation',
    celebrationSubtitle:
      'You distinguished assignment (`=`) from equality comparison (`==`) in `evens.py` without revealing the answer.',
    practicedTags: ['Conditionals', 'Modulo Operator', 'Equality vs Assignment'],
    stillTricky:
      'Keep an eye out for single `=` inside `if` statements—Python catches it as a `SyntaxError` right away.',
    nextExerciseId: 'ex-dict-get',
    messages: [
      {
        id: 'm-ev1',
        role: 'tutor',
        text: 'Check line 4 carefully: what is the difference between `=` and `==` inside an `if` check?',
        timestamp: new Date('2026-12-03T15:01:00Z').getTime(),
      },
      {
        id: 'm-ev2',
        role: 'student',
        text: 'Oh! = assigns a variable, == compares them.',
        timestamp: new Date('2026-12-03T15:02:00Z').getTime(),
      },
    ],
    tests: [
      {
        id: 'ev1',
        name: 'test_mixed_numbers',
        description: 'count_evens([1, 2, 3, 4, 6]) == 3',
        assertionCode: 'assert count_evens([1, 2, 3, 4, 6]) == 3',
        status: 'passed',
        output: 'count_evens([1, 2, 3, 4, 6]) == 3',
      },
      {
        id: 'ev2',
        name: 'test_no_evens',
        description: 'count_evens([1, 3, 5]) == 0',
        assertionCode: 'assert count_evens([1, 3, 5]) == 0',
        status: 'passed',
        output: 'count_evens([1, 3, 5]) == 0',
      },
      {
        id: 'ev3',
        name: 'test_empty_list',
        description: 'count_evens([]) == 0',
        assertionCode: 'assert count_evens([]) == 0',
        status: 'passed',
        output: 'count_evens([]) == 0',
      },
    ],
  },
  {
    id: 'session-word-freq',
    title: 'Word Frequency Counter',
    filename: 'word_freq.py',
    language: 'Python 3.12',
    experienceLevel: 'beginner',
    problemDesc: 'Count how many times each word appears in a list of words.',
    code: `def word_frequency(words):
    counts = {}
    for word in words:
        counts[word] = counts.get(word, 0) + 1
    return counts`,
    errorMessage: 'KeyError on line 4',
    concept: 'Dictionaries',
    conceptExplanation:
      'Using `.get(key, 0)` avoids `KeyError` when incrementing a key for the first time.',
    bugCategory: 'Dictionary KeyError',
    shortError: 'KeyError',
    dateLabel: 'Dec 1, 2026',
    createdAt: new Date('2026-12-01T14:00:00Z').getTime(),
    elapsedSeconds: 312,
    attempts: 4,
    hintsUsed: 2,
    hintLevel: 2,
    status: 'solved',
    diagnosisSummary: 'Detected KeyError on line 4',
    levelReason: 'Selected Step 2: Concept',
    celebrationSubtitle:
      'You handled missing keys safely in `word_freq.py` using dictionary default lookups.',
    practicedTags: ['Dictionaries', 'dict.get()', 'Accumulators'],
    stillTricky:
      'Remember that `counts[word] += 1` always tries to read `counts[word]` first before adding `1`.',
    nextExerciseId: 'ex-loop-bounds',
    messages: [
      {
        id: 'm-wf1',
        role: 'tutor',
        text: 'What happens the very first time the loop sees a word that is not in `counts` yet?',
        timestamp: new Date('2026-12-01T14:01:00Z').getTime(),
      },
    ],
    tests: [
      {
        id: 'wf1',
        name: 'test_repeated_words',
        description: 'word_frequency(["a", "b", "a"]) == {"a": 2, "b": 1}',
        assertionCode: 'assert word_frequency(["a", "b", "a"]) == {"a": 2, "b": 1}',
        status: 'passed',
        output: 'word_frequency(["a", "b", "a"]) == {"a": 2, "b": 1}',
      },
      {
        id: 'wf2',
        name: 'test_empty_list',
        description: 'word_frequency([]) == {}',
        assertionCode: 'assert word_frequency([]) == {}',
        status: 'passed',
        output: 'word_frequency([]) == {}',
      },
    ],
  },
  {
    id: 'session-reverse',
    title: 'Reverse String Slice',
    filename: 'reverse.py',
    language: 'Python 3.12',
    experienceLevel: 'intermediate',
    problemDesc: 'Reverse a string without using built-in reversed().',
    code: `def reverse_text(text):
    out = ""
    for i in range(len(text) - 1, -1, -1):
        out += text[i]
    return out`,
    errorMessage: 'Logic Bug: missing first character',
    concept: 'For Loops',
    conceptExplanation:
      'Python `range(start, stop, step)` stops right before `stop`. To include index `0` when stepping backwards, `stop` must be `-1`.',
    bugCategory: 'Loop Boundary Conditions',
    shortError: 'Logic Bug',
    dateLabel: 'Nov 28, 2026',
    createdAt: new Date('2026-11-28T11:00:00Z').getTime(),
    elapsedSeconds: 225,
    attempts: 2,
    hintsUsed: 1,
    hintLevel: 2,
    status: 'solved',
    diagnosisSummary: 'Detected off-by-one stop index',
    levelReason: 'Selected Step 2: Concept',
    celebrationSubtitle:
      'You fixed the backward `range()` stop boundary in `reverse.py` so index 0 is included.',
    practicedTags: ['For Loops', 'Negative Step range()', 'String Indexing'],
    stillTricky:
      'Watch out for `range(..., 0, -1)`—it stops at `1` because `stop` is always exclusive.',
    nextExerciseId: 'ex-dict-get',
    messages: [
      {
        id: 'm-rv1',
        role: 'tutor',
        text: 'When `range(start, 0, -1)` counts down, is `0` included or excluded?',
        timestamp: new Date('2026-11-28T11:01:00Z').getTime(),
      },
    ],
    tests: [
      {
        id: 'rv1',
        name: 'test_word',
        description: 'reverse_text("code") == "edoc"',
        assertionCode: 'assert reverse_text("code") == "edoc"',
        status: 'passed',
        output: 'reverse_text("code") == "edoc"',
      },
      {
        id: 'rv2',
        name: 'test_empty',
        description: 'reverse_text("") == ""',
        assertionCode: 'assert reverse_text("") == ""',
        status: 'passed',
        output: 'reverse_text("") == ""',
      },
    ],
  },
  {
    id: 'session-scores',
    title: 'Average Score Calculator',
    filename: 'scores.py',
    language: 'Python 3.12',
    experienceLevel: 'beginner',
    problemDesc: 'Compute the average of a list of exam scores, returning 0 for an empty list.',
    code: `def average_score(scores):
    if not scores:
        return 0
    return sum(scores) / len(scores)`,
    errorMessage: 'ZeroDivisionError: division by zero',
    concept: 'Edge Cases',
    conceptExplanation:
      'Always guard division operations against empty inputs where `len(items)` could be `0`.',
    bugCategory: 'NoneType AttributeError',
    shortError: 'ZeroDivisionError',
    dateLabel: 'Nov 25, 2026',
    createdAt: new Date('2026-11-25T16:00:00Z').getTime(),
    elapsedSeconds: 140,
    attempts: 1,
    hintsUsed: 0,
    hintLevel: 1,
    status: 'solved',
    diagnosisSummary: 'Detected ZeroDivisionError on empty input',
    levelReason: 'Selected Step 1: Observation',
    celebrationSubtitle:
      'You added an early guard for empty lists in `scores.py` with zero hints needed!',
    practicedTags: ['Edge Cases', 'Empty List Guard', 'Division Safety'],
    stillTricky:
      'Great independence! Always test empty `[]` and single-element inputs before finishing.',
    nextExerciseId: 'ex-loop-bounds',
    messages: [
      {
        id: 'm-sc1',
        role: 'tutor',
        text: 'What does `len(scores)` evaluate to if someone passes `[]`?',
        timestamp: new Date('2026-11-25T16:01:00Z').getTime(),
      },
    ],
    tests: [
      {
        id: 'sc1',
        name: 'test_normal_scores',
        description: 'average_score([80, 90, 100]) == 90',
        assertionCode: 'assert average_score([80, 90, 100]) == 90',
        status: 'passed',
        output: 'average_score([80, 90, 100]) == 90',
      },
      {
        id: 'sc2',
        name: 'test_empty_scores',
        description: 'average_score([]) == 0',
        assertionCode: 'assert average_score([]) == 0',
        status: 'passed',
        output: 'average_score([]) == 0',
      },
    ],
  },
];
