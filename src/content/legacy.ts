// The Eternal City of Legacy, deep below the Cradle: Python 2 code that never died.
// Its wardens and its spirit ask about porting legacy code to Python 3.
import type { Question } from './types';
import { mc, hard } from './dsl';
import type { WriteQuestion } from './types';

const P = (id: string) => `lg.${id}`;
export const LEGACY_QS: Question[] = [
  mc(P('q1'), 'Python 2 wrote `print "hi"`. How is it written in Python 3?', ['print("hi")', 'print "hi"', 'echo("hi")', 'print: "hi"'], 'print became a function in Python 3, so it needs parentheses (and gained sep=, end= and file=).'),
  mc(P('q2'), 'In Python 3, what is `7 / 2`?', ['3.5', '3', '4', '3.0'], 'Python 3\'s / is true division and always returns a float. In Python 2, 7 / 2 was 3.'),
  mc(P('q3'), 'Which operator floor-divides in BOTH Python 2 and 3?', ['//', '/', '%', 'div'], '// has always been floor division; use it when porting code that relied on Python 2\'s integer /.'),
  mc(P('q4'), 'Python 2\'s `xrange(n)` became what in Python 3?', ['range(n), a lazy range object', 'list(range(n))', 'iter(n)', 'It was removed with no replacement'], 'Python 3\'s range is lazy like xrange was; Python 2\'s range built a whole list.'),
  mc(P('q5'), 'Python 2\'s `raw_input()` is called what in Python 3?', ['input()', 'read()', 'raw_input()', 'sys.stdin()'], 'Python 2\'s input() evaluated what you typed (dangerous!). Python 3 renamed raw_input to input.'),
  mc(P('q6'), 'In Python 3, what does `d.keys()` return?', ['A live view of the keys', 'A list of the keys', 'A tuple of the keys', 'A set copy of the keys'], 'Views follow later changes to the dict. Wrap in list() if you need a snapshot.'),
  mc(P('q7'), 'In Python 3, what does `map(f, xs)` return?', ['A lazy iterator', 'A list', 'A tuple', 'A generator function'], 'map, filter and zip became lazy iterators; they can only be consumed once.'),
  mc(P('q8'), 'Which exception syntax is valid in Python 3?', ['except ValueError as e:', 'except ValueError, e:', 'except (ValueError) e:', 'catch ValueError as e:'], 'The comma form was Python 2 only, and it was ambiguous with catching a tuple of exceptions.'),
  mc(P('q9'), 'In Python 3, what is the type of "abc"?', ['str, which holds Unicode text', 'bytes', 'unicode', 'str, which holds raw bytes'], 'Python 3 separates text (str) from binary data (bytes). Python 2\'s str was bytes.'),
  mc(P('q10'), 'In Python 3, what does `"a" + b"b"` do?', ['Raises TypeError', 'Gives "ab"', 'Gives b"ab"', 'Gives "a98"'], 'Text and bytes never mix implicitly in Python 3: decode or encode first.'),
  mc(P('q11'), 'In Python 3, what does `1 < "a"` do?', ['Raises TypeError', 'Returns True', 'Returns False', 'Compares type names'], 'Python 2 ordered unrelated types arbitrarily; Python 3 refuses.'),
  mc(P('q12'), 'Which line lets Python 2 code use the Python 3 print function?', ['from __future__ import print_function', 'import print3', 'from py3 import print', '# -*- print: function -*-'], '__future__ imports switch on newer behaviour early, which made gradual migration possible.'),
  mc(P('q13'), 'Python 2 had `int` and `long`. What does Python 3 have?', ['One int type with unlimited precision', 'int and long, unchanged', 'int32 and int64', 'Only float'], 'Python 3 merged them: ints grow as big as memory allows.'),
  mc(P('q14'), 'How do you write the octal number 8 in Python 3?', ['0o10', '010', '0x8', 'o10'], 'Python 2 read 010 as octal; Python 3 makes that a SyntaxError and requires 0o.'),
  mc(P('q15'), 'Python 2 code says `d.has_key("a")`. The Python 3 version is:', ['"a" in d', 'd.contains("a")', 'd.has("a")', 'd.key("a")'], 'has_key was removed; the in operator works in both versions.'),
  mc(P('q16'), 'Which tool shipped with Python to convert Python 2 code automatically?', ['2to3', 'pip', 'futurize3', 'py-upgrade-all'], '2to3 rewrote the mechanical parts (print, except, dict methods). Behaviour changes still needed a human.'),
  mc(P('q17'), 'When did Python 2 reach its end of life?', ['January 1, 2020', 'December 3, 2008', 'January 1, 2015', 'It is still supported'], 'Python 3.0 shipped in 2008; Python 2.7 got its last release in 2020 after a long transition.'),
  mc(P('q18'), 'In Python 3, what does `zip("ab", "cd")` return?', ['A lazy iterator of tuples', 'A list of tuples', 'A dict', 'A string "acbd"'], 'Like map and filter, zip is lazy in Python 3; list() it to see everything.'),
];

export const LEGACY_HARD: Question[] = [
  hard(P('h1'), 'Python 3: what does this print?', ['float', 'int', '2', 'TypeError'], 'True division always gives a float, even for exact results like 4 / 2 == 2.0.', 'x = 5 / 2\nprint(type(x).__name__)'),
  hard(P('h2'), 'Python 3: what does this print?', ['2', '1', 'KeyError', 'TypeError'], 'keys() returns a live view, so it sees the key added afterwards.', "d = {'a': 1}\nk = d.keys()\nd['b'] = 2\nprint(len(k))"),
  hard(P('h3'), 'Python 3: what does this print?', ['[]', "['1', '2']", '[1, 2]', 'StopIteration'], 'map returns an iterator; the first list() consumed it, so the second gets nothing.', 'm = map(str, [1, 2])\nlist(m)\nprint(list(m))'),
  hard(P('h4'), 'Python 3: what does this print?', ['2 4', '3 4', '3.0 4.0', '2 3'], 'Python 3 rounds halves to the nearest even number (banker\'s rounding). Python 2 printed 3.0 4.0.', 'print(round(2.5), round(3.5))'),
  hard(P('h5'), 'Python 3: what does this print?', ['2', '1', 'é', 'UnicodeError'], 'é is one character but two bytes in UTF-8. len() of str counts characters, len() of bytes counts bytes.', "b = 'é'.encode('utf-8')\nprint(len(b))"),
  hard(P('h6'), 'Python 3: what does this print?', ['97', "b'a'", "'a'", 'a'], 'Indexing bytes gives an int in Python 3 (it gave a 1-char str in Python 2). Slice with [0:1] to get b"a".', "print(b'abc'[0])"),
  hard(P('h7'), 'Python 3: what happens?', ['TypeError', '[None, 1, 3]', '[1, 3, None]', '[3, 1, None]'], 'Python 3 cannot order None against ints. Python 2 put None first.', 'print(sorted([3, None, 1]))'),
  hard(P('h8'), 'Python 3: what does this print?', ["[('a', 0), ('b', 1)]", "[('a', 0), ('b', 1), (None, 2)]", 'ValueError', "{'a': 0, 'b': 1}"], 'zip stops at the shortest input. itertools.zip_longest pads instead.', "print(list(zip('ab', range(5))))"),
];

/** write-it-yourself challenges for those who skip the wardens */
export const LEGACY_WRITES: WriteQuestion[] = ([
  { id: 'w1', type: 'write', level: 'expert', tier: 'hard', mode: 'py',
    q: 'Port this: Python 2\'s `sum(xs) / len(xs)` silently floored for ints. Write `average(xs)` that returns the TRUE mean as a float, and 0.0 for an empty list.',
    starter: 'def average(xs):\n    ...', check: 'assert average([1, 2]) == 1.5\nassert average([4]) == 4.0\nassert average([]) == 0.0',
    solution: 'def average(xs):\n    return sum(xs) / len(xs) if xs else 0.0', explain: 'Python 3\'s / already gives a float; guard the empty list to avoid ZeroDivisionError.' },
  { id: 'w2', type: 'write', level: 'expert', tier: 'hard', mode: 'py',
    q: 'Legacy files hand you bytes, new code hands you str. Write `to_text(data)` that decodes bytes as UTF-8 and returns str values unchanged.',
    starter: 'def to_text(data):\n    ...', check: 'assert to_text(b"caf\\xc3\\xa9") == "café"\nassert to_text("hi") == "hi"',
    solution: 'def to_text(data):\n    if isinstance(data, bytes):\n        return data.decode("utf-8")\n    return data', explain: 'Decode at the boundary, work with str inside: the "Unicode sandwich".' },
  { id: 'w3', type: 'write', level: 'expert', tier: 'hard', mode: 'text',
    q: 'Rewrite this Python 2 line for Python 3, keeping its meaning: `print >>sys.stderr, "oops"`',
    accept: ['print("oops", file=sys.stderr)'], solution: 'print("oops", file=sys.stderr)', explain: 'The print function takes a file= argument instead of the >> chevron syntax.' },
] as WriteQuestion[]).map(w => ({ ...w, id: `lg.${w.id}` }));

export const WARDENS = [
  { id: 'warden-print', name: 'Warden of the Old Print', sheet: 'Spirit', intro: 'An armoured shade guards the bell tower. It still writes print without parentheses.' },
  { id: 'warden-div', name: 'Warden of Floored Division', sheet: 'Spirit2', intro: 'A shade that insists 7 / 2 is 3. It has insisted for a very long time.' },
];

export const ELDERHORN = {
  id: 'lg-boss', name: 'Elderhorn', title: 'Spirit of the First Interpreter',
  intro: 'A great stag of light rises from the still water. In its antlers glow the ghosts of a million scripts that were never ported.',
  hp: 240, hit: 32,
};
