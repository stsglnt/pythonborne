// Thimblewick Hollow: the first realm of Hearthwood. A village of burrows under one great oak.
// Python from the first line, how Python compares with Go, ideas every language shares, and working with git in a team.
// Gentle on purpose: mostly entry level, a few specialist questions.
import type { Region, Boss, Quest } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const;
/** a camp guarded by a small forest creature (a monster sheet id from art/monsters.ts) */
export const critter = (who: string, q: Quest): Quest => ({ ...q, critter: who });

const basics = critter('Mouse', camp('hh-basics', 'Pip, the Muddled Mouse', 'Python basics', ['Values and types', 'Strings and f-strings', 'Lists and indexing', 'None and truthiness', 'Loops'], 'slime', [
  'Every value has a type: int, float, str, bool, list, dict, None…',
  'Strings are immutable; f"Hello {name}" puts values inside text',
  'Lists are ordered and mutable; indexes start at 0 and -1 is the last item',
  'Empty things (0, "", [], {}, None) are falsy in an if',
  'for item in items: walks a collection; range(n) counts 0 to n-1',
], [
  { ...mc('1', 'What is printed?', ['acorn', 'a', 'n', 'An error'], 'Index 0 is the first item of the list.', 'pantry = ["acorn", "berry", "nut"]\nprint(pantry[0])'), why: ['pantry[0] picks the first item, and print shows only its first letter.', 'Index 0 means "no position yet", so Python prints the whole first item to be safe.'] },
  { ...mc('2', 'What does pantry[-1] give for ["acorn", "berry", "nut"]?', ['"nut"', '"acorn"', '"berry"', 'An IndexError'], 'Negative indexes count from the end: -1 is the last item.'), why: ['-1 counts back from the start, so it wraps around to the first item.', '-1 means the item just before the middle of the list.'] },
  { ...mc('3', 'Which line prints "Pip has 3 acorns" when name = "Pip" and n = 3?', ['print(f"{name} has {n} acorns")', 'print("{name} has {n} acorns")', 'print(name + " has " + n + " acorns")', 'print(f"name has n acorns")'], 'Only the f-string fills the braces; adding a str and an int raises a TypeError.'), why: ['Any string with braces is filled in by print, with or without an f in front.', 'Adding a str and an int with + works in print, because print turns everything into text.'] },
  { ...mc('4', 'Which of these values is falsy?', ['[]', '[0]', '"0"', '-1'], 'An empty list is falsy; a list with something in it is truthy, even if that something is 0.'), why: ['A list holding 0 is falsy, because the 0 inside makes the whole list count as false.', 'The string "0" is falsy, since it stands for the number zero.'] },
  { ...mc('5', 'What does range(3) produce when you loop over it?', ['0, 1, 2', '1, 2, 3', '0, 1, 2, 3', '3, 2, 1'], 'range stops before its end value.'), why: ['range(3) starts at 1 and counts up to 3, like counting on fingers.', 'range includes its end value, so range(3) also gives 3.'] },
  { ...mc('6', 'What is the type of 7 / 2 in Python 3?', ['float (3.5)', 'int (3)', 'int (4)', 'str'], 'A single slash always gives a float. Use // for whole-number division.'), why: ['7 / 2 gives a float only because 7 is an odd number.', 'A single slash rounds to the nearest whole number, so the result is an int.'] },
  { ...mc('7', 'How do you check that a value is None?', ['if value is None:', 'if value == "None":', 'if value.none():', 'if None(value):'], 'None is a single object, so compare by identity with "is".'), why: ['None is stored as the text "None", so comparing with a string is the clear way.', 'Every value has a .none() method that tells you if it is empty.'] },
  { ...mc('8', 'What does len("hedgehog") return?', ['8', '7', '9', '"hedgehog"'], 'len counts the characters of a string.'), why: ['len counts the letters but leaves out the last one, as indexes do.', 'len counts the vowels and consonants separately and adds one.'] },
]));

const funcs = critter('MouseBlack', camp('hh-funcs', 'The Squirrel Who Hoards Keys', 'Functions, dicts and errors', ['Functions and defaults', 'Dictionaries', 'Comprehensions', 'Exceptions', 'Mutable default trap'], 'imp', [
  'def greet(name, greeting="Hi"): defaults make arguments optional',
  'Dicts map keys to values: d["key"], d.get("key", default), d.items()',
  'List comprehensions: [x * 2 for x in nums if x > 0]',
  'try / except catches errors; raise your own with raise ValueError("…")',
  'Never use a mutable value (like []) as a default argument',
], [
  { ...mc('1', 'What does stash.get("walnut", 0) return when "walnut" is not a key?', ['0', 'None', 'A KeyError', '"walnut"'], 'get returns the default instead of raising.'), why: ['get raises a KeyError first and then returns the default after it is caught.', 'get returns None for a missing key; the 0 only sets the type of the result.'] },
  { ...mc('2', 'What is printed?', ['[2, 4, 6]', '[1, 2, 3]', '[2, 4, 6, 8]', '[1, 4, 9]'], 'The comprehension doubles every item.', 'print([n * 2 for n in [1, 2, 3]])'), why: ['The comprehension squares every item, so 1, 2, 3 grow bigger.', 'A comprehension adds one more item at the end, so the list gets longer.'] },
  { ...mc('3', 'Which loop gives you both keys and values of a dict d?', ['for key, value in d.items():', 'for key, value in d:', 'for key, value in d.keys():', 'for key, value in d.values():'], 'items() yields (key, value) pairs.'), why: ['Looping over a dict directly already gives (key, value) pairs.', 'keys() gives each key together with its value, as a pair.'] },
  { ...mc('4', 'What happens when you run int("seven")?', ['A ValueError is raised', 'It returns 7', 'It returns 0', 'It returns None'], 'Catch it with try / except ValueError if the input comes from a user.'), why: ['int() reads number words in English, so it gives back 7.', 'When int() cannot read the text it quietly returns 0.'] },
  { ...mc('5', 'Why is def add(item, basket=[]): a bug?', ['The same list is shared by every call that uses the default', 'Lists cannot be arguments', 'Defaults must come first', 'It is a syntax error'], 'Use basket=None and create the list inside the function.', undefined, S), why: ['Lists are not allowed as default values, so Python stops with an error.', 'Defaults must come before other arguments, so basket=[] is in the wrong place.'] },
  { ...mc('6', 'A function with no return statement returns…', ['None', '0', 'An empty string', 'Nothing: calling it is an error'], 'Every Python function returns something; by default it is None.'), why: ['A function without return gives back 0, the empty number.', 'Calling a function without return is an error, because there is nothing to hand back.'] },
  { ...mc('7', 'What does this print?', ['{"pip": 3}', '{"pip": 2}', '{3: "pip"}', 'An error'], 'Assigning to an existing key replaces its value.', 'stash = {"pip": 2}\nstash["pip"] = 3\nprint(stash)'), why: ['Assigning to an existing key adds a second "pip" entry, and print shows the first one.', 'The key and value swap places when a key is assigned again.'] },
  { ...mc('8', 'Which block always runs, error or not?', ['finally', 'else', 'except', 'raise'], 'finally is for cleanup, like closing a file.'), why: ['else always runs after try, whether an error happens or not.', 'except always runs at the end, even when nothing went wrong.'] },
]));

const idioms = critter('Racoon', camp('hh-idioms', 'Sir Tidy, the Particular Raccoon', 'Pythonic habits and tools', ['Virtual environments and pip', 'with and context managers', 'enumerate and zip', 'Type hints', 'async and await'], 'wizard', [
  'A virtual environment (python -m venv .venv) keeps each project\'s packages apart',
  'with open(path) as f: closes the file for you, even on errors',
  'enumerate(items) gives index and item; zip(a, b) walks two lists together',
  'Type hints (def f(x: int) -> str) document intent and let tools like mypy check it',
  'async def and await let one thread wait on many slow things (network, disk) at once',
], [
  { ...mc('1', 'Why create a virtual environment per project?', ['So each project has its own package versions without clashing', 'It makes Python run faster', 'It is required to print text', 'It encrypts your code'], 'Two projects can then need different versions of the same library.'), why: ['A virtual environment makes Python run faster, since it has fewer packages to load.', 'A virtual environment hides your code from other users by encrypting it.'] },
  { ...mc('2', 'What is the main benefit of with open("notes.txt") as f:?', ['The file is closed automatically, even if an error happens', 'The file opens faster', 'The file becomes read-only forever', 'It creates a backup'], 'with uses a context manager to clean up.'), why: ['with opens the file faster, because Python reads it all at once.', 'with makes a backup copy of the file before you change it.'] },
  { ...mc('3', 'What is printed?', ['0 oak\n1 elm', 'oak 0\nelm 1', '1 oak\n2 elm', 'oak\nelm'], 'enumerate yields (index, item), starting at 0.', 'for i, tree in enumerate(["oak", "elm"]):\n    print(i, tree)'), why: ['enumerate starts counting at 1, so the first tree is number 1.', 'enumerate gives the item first and the index second.'] },
  { ...mc('4', 'Do type hints stop Python from running code with the wrong types?', ['No: Python ignores them at run time; tools like mypy check them', 'Yes, always', 'Only in functions', 'Only for strings'], 'Hints are for people and checkers, not for the interpreter.', undefined, S), why: ['Python checks type hints every time a function is called, and raises a TypeError if they do not match.', 'Type hints are checked only for strings, because text is the easiest to get wrong.'] },
  { ...mc('5', 'What does list(zip(["a", "b"], [1, 2])) give?', ['[("a", 1), ("b", 2)]', '["a", "b", 1, 2]', '[("a", "b"), (1, 2)]', '{"a": 1, "b": 2}'], 'zip pairs items by position.'), why: ['zip joins the two lists end to end into one flat list.', 'zip always builds a dict, using the first list as keys.'] },
  { ...mc('6', 'When does async / await help the most?', ['When the program spends its time waiting on network or disk', 'When it does heavy maths on the CPU', 'When it prints a lot', 'Never in Python'], 'While one task waits, the event loop runs another.', undefined, S), why: ['async / await helps most with heavy maths, because it spreads the work over all CPU cores.', 'async / await makes printing faster, since the screen is updated in the background.'] },
  { ...mc('7', 'Where do a project\'s pinned dependencies usually live?', ['requirements.txt or pyproject.toml', 'README.md', '.gitignore', 'main.py'], 'pip install -r requirements.txt rebuilds the same environment.'), why: ['Dependencies live in the README, so people can read and install them by hand.', 'Dependencies are listed in .gitignore, so git knows to download them.'] },
  { ...mc('8', 'Which name follows the Python style guide (PEP 8) for a function?', ['count_acorns', 'CountAcorns', 'countAcorns', 'COUNT-ACORNS'], 'Functions and variables use snake_case; classes use CapWords.'), why: ['PEP 8 uses CapWords for functions, so they stand out from variables.', 'PEP 8 prefers camelCase for functions, as most languages do.'] },
], S));

const langs = critter('KappaGreen', camp('hh-langs', 'Shellby, the Well-Travelled Turtle', 'Go, and ideas every language shares', ['Compiled vs interpreted', 'Static vs dynamic typing', 'Go goroutines and channels', 'Big O and data structures', 'Concurrency and race conditions'], 'golem', [
  'Python and JavaScript are dynamically typed; Go is statically typed and compiles to a single native binary',
  'Go: simple language, fast builds, goroutines and channels for concurrency, a garbage collector',
  'Errors: Python raises exceptions, Go returns an error value next to the result',
  'Some ideas work in every language: Big O, hash maps, stacks and queues, race conditions',
  'Measure before you optimise; pick the language by the job and the team',
], [
  { ...mc('1', 'Which statement about typing is right?', ['Python checks types at run time; Go checks them when compiling', 'Both check types only at run time', 'Python is statically typed and Go is not', 'Go has no types'], 'Static typing catches many mistakes before the program runs.'), why: ['Both Python and Go check types only while the program runs.', 'Python is statically typed and checks before running, while Go checks later.'] },
  { ...mc('2', 'In Go, a lightweight function running concurrently is a…', ['goroutine', 'thread pool', 'coroutine object', 'promise'], 'Start one with the go keyword: go fetch(url).'), why: ['A goroutine is another name for a thread pool that Go creates for you.', 'In Go, a concurrent function becomes a promise that you await later.'] },
  { ...mc('3', 'How do goroutines usually pass data to each other?', ['Through channels', 'Through global variables only', 'Through files', 'They cannot share data'], 'Go\'s motto: share memory by communicating.'), why: ['Goroutines can only share data through global variables.', 'Goroutines pass data by writing to temporary files.'] },
  { ...mc('4', 'Looking up a key in a hash map (a Python dict, a JS Map, a Go map) usually takes…', ['Constant time on average, O(1)', 'Time that grows with the number of keys, O(n)', 'O(n²), because every key is compared with every other', 'O(n log n), because the keys are sorted first'], 'Hashing jumps straight to the right bucket; searching a plain list is O(n).', undefined, S), why: ['A dict compares the key with every stored key in turn, so it takes O(n).', 'A dict sorts its keys first and then searches them, so a lookup is O(n log n).'] },
  { ...mc('5', 'How does Go usually report a failure?', ['By returning an error value next to the result', 'By raising an exception', 'By printing and exiting', 'By returning -1 always'], 'value, err := doThing(); if err != nil { … }'), why: ['Go raises an exception that you catch with try and except, like Python.', 'Go prints the problem and exits the program, so no error value is needed.'] },
  { ...mc('6', 'Which data structure hands items out first in, first out, like a queue at the bakery?', ['A queue', 'A stack', 'A set', 'A hash map'], 'A stack is last in, first out, like a pile of plates.'), why: ['A stack hands out the first item first, like a queue at the bakery.', 'A set keeps items in the order they arrived and gives the oldest first.'] },
  { ...mc('7', 'Part of your program is slow. What should you do first?', ['Profile it to find where the time actually goes', 'Rewrite it all in a faster language', 'Add more servers straight away', 'Delete the tests so the build is quicker'], 'Measure first: the slow part is often not where you guess.', undefined, S), why: ['Rewriting in a faster language is the first step, because Python code is always the slow part.', 'Adding more servers fixes slow code straight away, so measuring can wait.'] },
  { ...mc('8', 'You need a small web service with simple concurrency and a single binary to deploy. A natural fit is…', ['Go', 'A spreadsheet', 'Bash', 'Assembly'], 'Go compiles to one static binary and has concurrency built in.'), why: ['Bash compiles to a single binary and has goroutines built in.', 'Assembly is the usual choice for small web services because it has built-in concurrency.'] },
]));

const git = critter('Bamboo', camp('hh-git', 'The Knotted Hedgehog', 'Git and working together', ['Commits and branches', 'Pull requests and code review', 'Merge vs rebase', 'Merge conflicts', 'Good commit messages'], 'snake', [
  'A commit is a snapshot with a message; a branch is a movable pointer to a commit',
  'Work on a branch, open a pull request, get a review, then merge',
  'Merge keeps history as it happened (with a merge commit); rebase replays your commits on top of another branch',
  'A conflict means two changes touched the same lines: you decide the final text',
  'Commit messages explain why, in a short summary line',
], [
  { ...mc('1', 'What does git switch -c feature/burrow do?', ['Creates a new branch and moves onto it', 'Deletes the branch', 'Merges the branch into main', 'Pushes the branch'], 'Older guides use git checkout -b for the same thing.'), why: ['git switch -c deletes the old branch and renames it to feature/burrow.', '-c stands for "commit", so it commits your changes onto the branch.'] },
  { ...mc('2', 'What is the purpose of a pull request?', ['To propose changes so teammates can review and discuss them before merging', 'To download the latest code', 'To delete old branches', 'To speed up the build'], 'Review catches bugs and spreads knowledge.'), why: ['A pull request downloads the latest code from the server to your computer.', 'A pull request is a way to delete old branches after they are merged.'] },
  { ...mc('3', 'Git reports a merge conflict. What does it mean?', ['Two branches changed the same lines, and a person must choose the result', 'The repository is broken', 'Someone deleted the remote', 'Your internet is down'], 'Edit the file, keep the right lines, remove the markers, then commit.'), why: ['A merge conflict means the repository is broken and must be cloned again.', 'A conflict means someone deleted the remote while you were working.'] },
  { ...mc('4', 'Which commit message is most useful?', ['"Fix crash when the pantry list is empty"', '"stuff"', '"fixed it"', '"asdf"'], 'Say what changed and why, in a short line.'), why: ['"fixed it" is the best message, because short messages keep the history tidy.', '"stuff" is fine, since git already records every changed line.'] },
  { ...mc('5', 'What does git rebase main do on your feature branch?', ['Replays your commits on top of the latest main', 'Deletes main', 'Creates a merge commit', 'Uploads your branch'], 'Do not rebase commits others already pulled: it rewrites history.', undefined, S), why: ['git rebase main creates a merge commit that joins both branches.', 'git rebase main uploads your branch to the server on top of main.'] },
  { ...mc('6', 'git pull is roughly the same as…', ['git fetch followed by a merge (or rebase)', 'git push', 'git clone', 'git commit'], 'fetch downloads; the second step combines.'), why: ['git pull is the same as git push, just in the other direction.', 'git pull is the same as git clone, run again inside an existing folder.'] },
  { ...mc('7', 'A kind, useful code review comment looks like…', ['"This loops over the list twice; could we do it in one pass?"', '"This is wrong."', '"Who wrote this?"', '"Rewrite everything."'], 'Be specific, suggest, and review the code, not the person.'), why: ['A short "This is wrong." is kindest, because it saves the author reading time.', 'Asking "Rewrite everything." is helpful, since a fresh start avoids small bugs.'] },
  { ...mc('8', 'What should go in .gitignore?', ['Files that should never be committed, like .venv/, node_modules/ and .env', 'Your source code', 'The README', 'Tests'], 'Secrets and generated files stay out of the repository.'), why: ['.gitignore holds your source code, so git keeps it safe and private.', 'Tests go in .gitignore so they do not slow down every commit.'] },
]));

export const hollow: Region = {
  id: 'hw-hollow',
  name: 'Thimblewick Hollow',
  subtitle: 'Python, Its Cousins, and Working Together',
  stat: 'Roots',
  theme: 23, style: 'wild', scene: 'hollow',
  subject: 'Python fundamentals, how Python compares with Go, ideas every language shares, and git and teamwork',
  tagline: 'A village of round doors under one enormous oak. The kettle is always on, and somebody always needs a hand.',
  quests: [basics, funcs, idioms, langs, git],
  forges: [{
    id: 'hh-forge', name: 'The Acorn Workbench', x: 0, y: 0,
    challenges: [
      { id: 'hhf-pantry', title: 'Counting the Pantry', prompt: 'The badgers keep a list of everything in the pantry, one word per item, like ["acorn", "berry", "acorn"].\n\nWrite `count_items(items)` that returns a dict mapping each item to how many times it appears.\n\ncount_items(["acorn", "berry", "acorn"]) → {"acorn": 2, "berry": 1}',
        starter: 'def count_items(items):\n    pass\n',
        tests: 'assert count_items([]) == {}\nassert count_items(["acorn", "berry", "acorn"]) == {"acorn": 2, "berry": 1}\nassert count_items(["nut"] * 4) == {"nut": 4}',
        hint: 'Start with counts = {}. For each item: counts[item] = counts.get(item, 0) + 1.',
        solution: 'def count_items(items):\n    counts = {}\n    for item in items:\n        counts[item] = counts.get(item, 0) + 1\n    return counts\n' },
      { id: 'hhf-share', title: 'Sharing the Berries', prompt: 'Friends share berries fairly. Write `share(berries, friends)` returning a tuple (each, left): how many berries each friend gets and how many are left over.\n\nIf there are no friends, raise ValueError.\n\nshare(10, 3) → (3, 1)',
        starter: 'def share(berries, friends):\n    pass\n',
        tests: 'assert share(10, 3) == (3, 1)\nassert share(9, 3) == (3, 0)\nassert share(2, 5) == (0, 2)\ntry:\n    share(4, 0)\n    assert False, "should raise"\nexcept ValueError:\n    pass',
        hint: 'divmod(berries, friends) gives both numbers at once. Check friends == 0 first.',
        solution: 'def share(berries, friends):\n    if friends == 0:\n        raise ValueError("nobody to share with")\n    return divmod(berries, friends)\n' },
    ],
  }],
  bosses: [
    { ...boss('hh-tangle', 'Thistlewick', 'the Hedgehog Who Rolled Into Every Branch', 'fw-hedgehog',
      'A hedgehog the size of a haystack has rolled through every garden in the Hollow and come out wearing all of them. Leaves, string, a sock. It is very sorry, and very prickly.',
      ['hh-git', 'hh-langs'], [
        { ...hard('h1', 'You and a friend both edited line 12 of pantry.py on different branches. What happens when you merge?', ['A conflict: git asks you to pick the final version of that line', 'Git keeps both lines silently', 'Git keeps the older line', 'The merge deletes the file'], 'Conflicts are normal; read both sides and decide.'), why: ['Git keeps both lines side by side silently, so nothing is lost.', 'Git always keeps the older line, because it was there first.'] },
        { ...hard('h2', 'Which is safest on a branch other people have already pulled?', ['git revert to add a commit that undoes the change', 'git reset --hard and force push', 'Deleting the branch', 'Rebasing it onto main and force pushing'], 'revert adds history instead of rewriting it.'), why: ['git reset --hard with a force push is safest, because it leaves a clean history.', 'Rebasing onto main and force pushing is safest, since it keeps everyone in sync.'] },
        { ...hard('h3', 'In Go, what does this pattern check?', ['Whether the call failed', 'Whether the value is zero', 'Whether a goroutine finished', 'Whether the file is empty'], 'Go returns errors as values; nil means no error.', 'value, err := readPantry()\nif err != nil {\n    return err\n}'), why: ['The pattern checks whether the value is zero, since nil means the number 0.', 'err != nil checks whether the goroutine that read the pantry has finished.'] },
        { ...order('h4', 'Put a friendly pull request workflow in order.', ['Create a branch for the change', 'Commit small steps with clear messages', 'Push and open a pull request', 'Answer review comments and update', 'Merge once approved and checks pass'], 'Branch, commit, push, review, merge.'), why: ['You open the pull request first, then create the branch, so reviewers see every step.', 'Merging comes before review, because reviewers look at the code once it is in main.'] },
      ], 140, 18), field: true, x: 30, y: 33 } as Boss,
    boss('hh-boss', 'Bramwell', 'the Grumpy Badger of the Great Oak', 'fw-badger',
      'At the roots of the great oak, in an armchair far too small, sits a badger who has been asked "can you help me with this?" one time too many. He harrumphs. He will help you, he says, if you can prove you have been paying attention.',
      ['hh-basics', 'hh-funcs', 'hh-idioms', 'hh-langs', 'hh-git'], [
        { ...hard('h1', 'What is printed?', ['[1, 2] [1, 2]', '[1] [2]', '[1, 2] [2]', '[] [1, 2]'], 'Both calls share the same default list: the classic mutable default trap.', 'def add(x, basket=[]):\n    basket.append(x)\n    return basket\na = add(1)\nb = add(2)\nprint(a, b)', S), why: ['Each call gets a fresh empty list, but print joins them together.', 'The default list is reset after each call, so b only holds 2.'] },
        { ...hard('h2', 'What is printed?', ['berry', 'acorn', 'None', 'A KeyError'], 'The second assignment replaces the value for "snack".', 'pantry = {"snack": "acorn"}\npantry["snack"] = "berry"\nprint(pantry.get("snack"))'), why: ['get returns the first value ever stored for a key, so it gives "acorn".', 'Assigning to a key twice removes it, so get returns None.'] },
        { ...hard('h3', 'What is printed?', ['[1, 9]', '[1, 3, 5, 7, 9]', '[3, 5, 7]', '[9, 1]'], 'items[::4] takes every fourth item, starting at index 0.', 'items = [1, 3, 5, 7, 9]\nprint(items[::4])', S), why: ['[::4] stops after four items, so it takes the first four values.', '[::4] skips the first and last items, then keeps the middle ones.'] },
        { ...hard('h4', 'Binary search looks for a value in a sorted list of 1,000,000 items. At most about how many steps does it need?', ['About 20', 'About 1,000', 'About 500,000', 'About 1,000,000'], 'Each step halves the range, and 2^20 is about a million: O(log n).'), why: ['Binary search checks items one by one, so it may need up to 1,000,000 steps.', 'Binary search checks half of the list in a row, so it needs about 500,000 steps.'] },
        { ...hard('h5', 'A teammate\'s pull request has a bug. The best review comment is…', ['Point to the exact line, explain the case that breaks, and suggest a fix', 'Approve it to be nice', 'Reject it with no comment', 'Fix it yourself silently in main'], 'Specific and kind beats vague or harsh.'), why: ['Approving it is best, because the bug can be fixed later in a new pull request.', 'Fixing it yourself in main is kindest, since the author does not have to do anything.'] },
        { ...order('h6', 'Order the lines so the function counts only ripe berries.', ['def ripe_count(berries):', '    count = 0', '    for b in berries:', '        if b["ripe"]:', '            count += 1', '    return count'], 'Start the counter, loop, check, add, return.'), why: ['The counter starts inside the loop, so it begins fresh for each berry.', 'return goes inside the for loop, so the count is handed back after each berry.'] },
      ], 200, 22),
  ],
};
