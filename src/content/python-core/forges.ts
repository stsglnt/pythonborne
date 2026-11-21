import type { Forge } from '../types';

export const forgeFirstFlame: Forge = {
  id: 'pc-forge-1',
  name: 'Forge of First Flame',
  x: 39, y: 42,
  challenges: [
    {
      id: 'f1-count',
      title: 'Word Tally',
      prompt: 'Write `count_words(text)` that returns a dict mapping each lowercase word to how many times it appears. Words are separated by whitespace.\n\nExample: count_words("The cat the") → {"the": 2, "cat": 1}',
      starter: 'def count_words(text):\n    # your code here\n    pass\n',
      tests: 'assert count_words("The cat the") == {"the": 2, "cat": 1}, \'count_words("The cat the")\'\nassert count_words("") == {}, "empty string should give {}"\nassert count_words("a  b\\na") == {"a": 2, "b": 1}, "split on any whitespace"',
      hint: 'text.lower().split() handles any whitespace. Then use dict.get(w, 0) + 1, or collections.Counter.',
      solution: 'from collections import Counter\n\ndef count_words(text):\n    return dict(Counter(text.lower().split()))\n',
    },
    {
      id: 'f1-flatten',
      title: 'Melt the Grid',
      prompt: 'Write `flatten(grid)` that turns a list of lists into one flat list, and `evens_squared(nums)` that returns the squares of the even numbers only. Use comprehensions.\n\nflatten([[1, 2], [3], []]) → [1, 2, 3]\nevens_squared([1, 2, 3, 4]) → [4, 16]',
      starter: 'def flatten(grid):\n    pass\n\ndef evens_squared(nums):\n    pass\n',
      tests: 'assert flatten([[1, 2], [3], []]) == [1, 2, 3], "flatten basic"\nassert flatten([]) == [], "flatten empty"\nassert evens_squared([1, 2, 3, 4]) == [4, 16], "evens_squared basic"\nassert evens_squared([-2, 7]) == [4], "negative evens count too"',
      hint: '[x for row in grid for x in row] / [n * n for n in nums if n % 2 == 0]',
      solution: 'def flatten(grid):\n    return [x for row in grid for x in row]\n\ndef evens_squared(nums):\n    return [n * n for n in nums if n % 2 == 0]\n',
    },
    {
      id: 'f1-parse',
      title: 'Sift the Ore',
      prompt: 'Write `parse_ints(items)` that converts each item to int and returns the list, skipping items that can\'t be converted (int() raises ValueError or TypeError).\n\nparse_ints(["1", "x", " 3 ", None, 4.0]) → [1, 3, 4]',
      starter: 'def parse_ints(items):\n    result = []\n    # your code here\n    return result\n',
      tests: 'assert parse_ints(["1", "x", " 3 ", None, 4.0]) == [1, 3, 4], "mixed input"\nassert parse_ints([]) == [], "empty"\nassert parse_ints(["-7"]) == [-7], "negative numbers"',
      hint: 'Loop with try: result.append(int(item)) / except (ValueError, TypeError): continue',
      solution: 'def parse_ints(items):\n    result = []\n    for item in items:\n        try:\n            result.append(int(item))\n        except (ValueError, TypeError):\n            continue\n    return result\n',
    },
  ],
};

export const forgeSerpentAnvil: Forge = {
  id: 'pc-forge-2',
  name: "Serpent's Anvil",
  x: 41, y: 11,
  challenges: [
    {
      id: 'f2-vector',
      title: 'Forge a Vector',
      prompt: 'Create class `Vector` with x and y.\n- Vector(1, 2) + Vector(3, 4) == Vector(4, 6)\n- repr(Vector(1, 2)) == "Vector(1, 2)"\n- abs(Vector(3, 4)) == 5.0\n- Vectors must still work in a set (equal vectors → one element).',
      starter: 'class Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n',
      tests: 'assert Vector(1, 2) + Vector(3, 4) == Vector(4, 6), "__add__ / __eq__"\nassert repr(Vector(1, 2)) == "Vector(1, 2)", "__repr__"\nassert abs(Vector(3, 4)) == 5.0, "__abs__"\nassert len({Vector(1, 1), Vector(1, 1)}) == 1, "__hash__ consistent with __eq__"\nassert Vector(1, 2) != "Vector(1, 2)", "comparing to other types should not crash"',
      hint: 'Define __add__, __eq__ (return NotImplemented for non-Vectors), __hash__ returning hash((self.x, self.y)), __repr__ and __abs__ (math.hypot).',
      solution: 'import math\n\nclass Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\n    def __add__(self, other):\n        return Vector(self.x + other.x, self.y + other.y)\n\n    def __eq__(self, other):\n        if not isinstance(other, Vector):\n            return NotImplemented\n        return (self.x, self.y) == (other.x, other.y)\n\n    def __hash__(self):\n        return hash((self.x, self.y))\n\n    def __repr__(self):\n        return f"Vector({self.x}, {self.y})"\n\n    def __abs__(self):\n        return math.hypot(self.x, self.y)\n',
    },
    {
      id: 'f2-stack',
      title: 'Stack of Ingots',
      prompt: 'Create class `Stack` with push(item), pop() and peek().\n- len(stack) gives the size; an empty stack is falsy.\n- pop() and peek() on an empty stack raise IndexError("empty stack").',
      starter: 'class Stack:\n    def __init__(self):\n        self._items = []\n',
      tests: 's = Stack()\nassert not s, "empty stack should be falsy"\ns.push(1); s.push(2)\nassert len(s) == 2 and s, "len / truthiness"\nassert s.peek() == 2, "peek returns top without removing"\nassert s.pop() == 2 and s.pop() == 1, "pop order (LIFO)"\ntry:\n    s.pop()\n    raise AssertionError("pop on empty should raise IndexError")\nexcept IndexError as e:\n    assert str(e) == "empty stack", "message should be \'empty stack\'"',
      hint: '__len__ returns len(self._items). Truthiness then works automatically. Check `if not self._items: raise IndexError("empty stack")`.',
      solution: 'class Stack:\n    def __init__(self):\n        self._items = []\n\n    def push(self, item):\n        self._items.append(item)\n\n    def pop(self):\n        if not self._items:\n            raise IndexError("empty stack")\n        return self._items.pop()\n\n    def peek(self):\n        if not self._items:\n            raise IndexError("empty stack")\n        return self._items[-1]\n\n    def __len__(self):\n        return len(self._items)\n',
    },
    {
      id: 'f2-group',
      title: 'Sort the Scales',
      prompt: 'Write `group_by_length(words)` returning a dict {length: sorted list of unique words with that length}, with keys in ascending order.\n\ngroup_by_length(["bb", "a", "cc", "bb"]) → {1: ["a"], 2: ["bb", "cc"]}',
      starter: 'def group_by_length(words):\n    pass\n',
      tests: 'r = group_by_length(["bb", "a", "cc", "bb"])\nassert r == {1: ["a"], 2: ["bb", "cc"]}, "basic grouping, duplicates removed"\nassert list(r) == [1, 2], "keys ascending"\nassert group_by_length([]) == {}, "empty"',
      hint: 'Collect into a defaultdict(set), then build {k: sorted(v) for k, v in sorted(groups.items())}.',
      solution: 'from collections import defaultdict\n\ndef group_by_length(words):\n    groups = defaultdict(set)\n    for w in words:\n        groups[len(w)].add(w)\n    return {k: sorted(v) for k, v in sorted(groups.items())}\n',
    },
  ],
};
