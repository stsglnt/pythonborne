import type { Region } from './types';
import { mc, hard, camp, boss } from './dsl';

const S = 'specialist' as const;

const env = camp('tl-env', 'Venv Salamander', 'Installing Python, virtual environments and pip', ['Installing python: pyenv, others', 'Package management basics: pip, virtualenv'], 'slime', [
  'Installing and switching Python versions (pyenv, the python.org installers, uv python)',
  'Virtual environments: why, how (python -m venv), activation',
  'pip basics: install, uninstall, freeze, requirements files, version specifiers',
  'python -m pip vs pip; pipx for CLI tools; uv as a fast all-in-one alternative',
], [
  mc('1', 'Create a virtual environment in the project:', ['python -m venv .venv', 'pip venv create', 'virtualenv --global', 'npm init venv'], 'Activate with source .venv/bin/activate (or .venv\\Scripts\\activate on Windows).'),
  mc('2', 'Why use a virtual environment?', ['Isolate each project\'s dependencies and versions', 'Make Python faster', 'Required to run any script', 'To encrypt packages'], 'It\'s the same idea as node_modules per project.'),
  mc('3', 'Install everything listed in requirements.txt:', ['pip install -r requirements.txt', 'pip install requirements.txt', 'pip read requirements', 'python requirements.txt'], 'pip freeze > requirements.txt captures the exact installed versions.'),
  mc('4', 'What does pyenv do?', ['Installs and switches between multiple Python versions', 'Creates Docker images', 'Formats code', 'Runs tests'], 'A .python-version file pins the version per project.'),
  mc('5', 'Why prefer `python -m pip install x` over `pip install x`?', ['It guarantees pip belongs to the interpreter you\'re actually using', 'It\'s faster', 'It skips dependencies', 'It installs globally'], 'Avoids "installed but can\'t import" surprises.'),
  mc('6', '`requests~=2.31` means:', ['Compatible release: >=2.31, <3.0', 'Exactly 2.31', 'Any version', 'Below 2.31'], '== pins exactly. ~= allows compatible updates.'),
  mc('7', 'Install a CLI tool (like black or httpie) globally but isolated:', ['pipx install black', 'sudo pip install black', 'pip install --user everything', 'Copy it into /usr/bin'], 'pipx gives each tool its own venv.'),
  mc('8', 'uv is:', ['A very fast Rust-based replacement for pip/venv/pip-tools (and project manager)', 'A web server', 'A testing framework', 'A Python version'], 'uv venv, uv pip install, or uv init / uv add.'),
]);

const pkg = camp('tl-pkg', 'Packaging Imp', 'Packaging and code quality: pyproject, poetry/pipenv, repositories, PyPI, PEP 8, linters and formatters', ['Package management: pipenv, poetry', 'Python package repos (public and private)', 'Building and distributing packages: setuptools, PyPI', 'Styling and linting: PEP 8, pyflakes/flake8, black'], 'imp', [
  'pyproject.toml as the central config; lock files for reproducible installs',
  'Poetry / Pipenv / uv workflows; public (PyPI) and private indexes',
  'Building wheels/sdists and publishing (python -m build, twine)',
  'PEP 8, linters (flake8/pyflakes, ruff) vs formatters (black, ruff format); pre-commit hooks',
], [
  mc('1', 'The modern central project config file:', ['pyproject.toml', 'setup.cfg only', 'package.json', 'requirements.ini'], 'It holds metadata, dependencies and tool configs (ruff, pytest, black...).'),
  mc('2', 'Why commit a lock file (poetry.lock, uv.lock, Pipfile.lock)?', ['Reproducible installs: everyone gets the exact same versions', 'To lock the git repo', 'For speed only', 'It\'s required by Python'], 'Like package-lock.json in npm.'),
  mc('3', 'Install from a private company index as well as PyPI:', ['pip install --extra-index-url https://pypi.company/simple pkg', 'pip install private:pkg', 'Upload to GitHub only', 'Not possible'], 'Beware of dependency confusion attacks; prefer a single proxied index.'),
  mc('4', 'Build distributable artifacts:', ['python -m build (creates a wheel and an sdist)', 'zip -r', 'pip freeze', 'python setup.py run'], 'twine upload dist/* publishes them to PyPI.'),
  mc('5', 'black vs flake8:', ['black reformats code automatically; flake8 reports style and lint errors', 'They are the same tool', 'flake8 formats, black lints', 'Both are test runners'], 'ruff does both, very fast.'),
  mc('6', 'PEP 8 naming:', ['snake_case functions/variables, PascalCase classes, UPPER_CASE constants', 'camelCase everywhere', 'PascalCase functions', 'kebab-case variables'], 'Coming from TypeScript, camelCase is the habit to drop.'),
  mc('7', 'Run linters automatically before each commit:', ['pre-commit hooks (.pre-commit-config.yaml)', 'A cron job', 'Manually once a year', 'Husky only'], 'pre-commit is the Python equivalent of Husky + lint-staged.'),
  mc('8', 'Poetry: add a dependency and update the lock file:', ['poetry add httpx', 'poetry install httpx --save', 'pip add httpx', 'poetry require httpx'], 'poetry install installs from the lock file.'),
]);

const unit = camp('tl-unit', 'Unittest Wraith', 'Testing fundamentals with unittest', ['Acceptance Testing', 'Integration Testing', 'Unit Testing', 'unittest basics: test fixture, assertions, test case, test suite, test runner', 'Organizing tests and test discovery', 'Organizing test code', 'Distinguishing test iterations using subtests'], 'golem', [
  'Unit vs integration vs acceptance tests; the test pyramid',
  'unittest.TestCase, test_ methods, assertions, setUp/tearDown (and class-level fixtures)',
  'Test discovery and organizing test code',
  'subTest for parameter-like iterations',
], [
  mc('1', 'A unit test:', ['Tests a small piece of code in isolation (dependencies faked)', 'Tests the whole system through the UI', 'Tests only databases', 'Is always slow'], 'Integration tests check that pieces work together. Acceptance tests check user-facing behaviour.'),
  mc('2', 'In unittest, which methods are run as tests?', ['Methods whose names start with test in a TestCase subclass', 'All methods', 'Methods decorated with @test', 'Only setUp'], 'The test runner discovers and calls them.'),
  mc('3', 'Code that runs before EACH test method:', ['setUp()', 'setUpClass()', '__init__ only', 'beforeAll()'], 'setUpClass runs once per class. tearDown runs after each test.'),
  mc('4', 'Assert that a function raises ValueError:', ['with self.assertRaises(ValueError): parse("x")', 'self.assertTrue(ValueError)', 'try/except and pass', 'self.raises(ValueError)'], 'assertRaisesRegex also checks the message.'),
  mc('5', 'Discover and run all tests in the project:', ['python -m unittest discover', 'python tests.py --all', 'unittest run *', 'pip test'], 'By default it finds test*.py files.'),
  mc('6', 'Check several inputs in one test so each failure is reported separately:', ['with self.subTest(n=n): ... inside the loop', 'Copy the test 10 times', 'Use assertAll', 'Not possible'], 'pytest\'s parametrize is the more popular equivalent.'),
  mc('7', 'The test pyramid suggests:', ['Many fast unit tests, fewer integration tests, few end-to-end tests', 'Mostly end-to-end tests', 'Only manual testing', 'Equal numbers of each'], 'E2E tests are slow and flaky; unit tests are cheap.'),
  mc('8', 'What is a test fixture?', ['The setup (and teardown) a test needs: data, objects, temp files, connections', 'A broken test', 'A test report', 'A linter rule'], 'pytest made fixtures a first-class feature.'),
]);

const pyt = camp('tl-pytest', 'Fixture Fiend', 'pytest: fixtures, parametrization and everyday usage', ['pytest', 'test parametrization'], 'imp', [
  'Plain assert with introspection; test discovery rules',
  'Fixtures: injection by name, scopes, yield teardown, conftest.py, built-ins (tmp_path, monkeypatch, capsys)',
  '@pytest.mark.parametrize, pytest.raises, markers (skip, xfail)',
  'Useful CLI flags (-k, -x, -q/-v, --lf)',
], [
  mc('1', 'How do you assert in pytest?', ['A plain assert; pytest rewrites it to show detailed diffs', 'self.assertEqual only', 'pytest.assert()', 'expect(x).toBe(y)'], 'Very readable compared to unittest\'s assert methods.'),
  mc('2', 'How does a test get a fixture?', ['By naming the fixture as a test function parameter', 'By importing it', 'Via a global variable', 'With @use_fixture'], 'Fixtures in conftest.py are available to every test in that folder.'),
  mc('3', 'A fixture that sets up a DB once per test session and cleans up:', ['@pytest.fixture(scope="session") with yield, cleanup after the yield', 'A global at import', 'setUp in every test', 'Not possible'], 'Scopes: function (default), class, module, package, session.'),
  mc('4', 'Run one test with several inputs:', ['@pytest.mark.parametrize("a,b,expected", [(1, 2, 3), (2, 2, 4)])', 'for loops with no reporting', '@pytest.repeat', 'Copy-paste the test'], 'Each case is reported as its own test.'),
  mc('5', 'Assert an exception and its message:', ['with pytest.raises(ValueError, match="negative"):', 'pytest.fail()', 'assert raises', 'try/except/pass'], 'match takes a regex.'),
  mc('6', 'A built-in fixture giving a unique temporary directory:', ['tmp_path', 'tempdir', 'fs', 'disk'], 'monkeypatch sets env vars and attributes; capsys captures output.'),
  mc('7', 'Run only tests whose names contain "login", and stop at the first failure:', ['pytest -k login -x', 'pytest --only login --stop', 'pytest login!', 'pytest -l -s'], '--lf reruns only last time\'s failures.'),
  mc('8', 'Mark a test as expected to fail (known bug):', ['@pytest.mark.xfail', '@pytest.mark.broken', '@skip_if_fail', '@pytest.fail'], '@pytest.mark.skip(reason=...) skips a test.'),
], S);

const mock = camp('tl-mock', 'Mock Mimic', 'Mocks, testing databases and async code, TDD/BDD, coverage, tox, monitoring', ['MagicMock, patch', 'Testing DB', 'Async', 'TDD', 'BDD', 'Measuring code coverage: Coverage.py', 'Test runners: Tox', 'Logging and monitoring (scout, newrelic, amazon x-ray, etc.)'], 'golem', [
  'unittest.mock: Mock/MagicMock, return_value, side_effect, assert_called_once_with; patch where the name is looked up',
  'Testing with databases: transaction rollback per test, test containers, factories',
  'Async tests (pytest-asyncio / anyio); TDD (red-green-refactor) and BDD (given-when-then)',
  'coverage.py / pytest-cov, tox/nox; production monitoring/APM (New Relic, Scout, AWS X-Ray)',
], [
  mc('1', 'app/service.py does `import requests` and calls requests.get. What do you patch?', ['"app.service.requests.get" (where it\'s looked up)', '"requests.get" always', '"get"', '"urllib"'], 'Patch the name in the module under test.'),
  mc('2', 'Make a mock return different values on successive calls, or raise:', ['mock.side_effect = [1, 2, ValueError()]', 'mock.return_value = [1, 2]', 'mock.values()', 'mock.cycle()'], 'side_effect can also be a function.'),
  mc('3', 'Verify a mock was called exactly once with given args:', ['mock.assert_called_once_with("a", x=1)', 'assert mock.called == "a"', 'mock.verify()', 'mock.check_once()'], 'MagicMock also supports dunder methods like __len__ and __enter__.'),
  mc('4', 'A common way to isolate DB tests:', ['Wrap each test in a transaction and roll it back (or use a disposable test DB/container)', 'Use production data', 'Never test DB code', 'Run tests in parallel against one shared DB without isolation'], 'testcontainers can start a real Postgres in Docker for tests.'),
  mc('5', 'Test an async function with pytest:', ['Mark it async with pytest-asyncio / anyio (e.g. @pytest.mark.asyncio) and await inside', 'asyncio.run in every test is the only way', 'Async can\'t be tested', 'Use time.sleep'], 'Plugins provide the event loop for you.'),
  mc('6', 'TDD\'s loop:', ['Red (failing test) → Green (make it pass) → Refactor', 'Write code, then never test', 'Refactor → Red → Deploy', 'Green → Red → Green'], 'BDD phrases tests as Given / When / Then scenarios (behave, pytest-bdd).'),
  mc('7', '100% line coverage means:', ['Every line ran during tests, not that the code is correct or every case is tested', 'There are no bugs', 'Every branch is tested', 'Tests are fast'], 'pytest --cov=app --cov-report=term-missing shows uncovered lines.'),
  mc('8', 'tox / nox are used to:', ['Run tests across multiple Python versions/environments automatically', 'Format code', 'Monitor production', 'Build Docker images'], 'They build a fresh virtualenv per environment (py312, py313, lint...) and run your commands in each. Monitoring production is a job for APM tools.'),
], 'expert');

export const workshop: Region = {
  id: 'workshop',
  name: 'The Emberworks',
  subtitle: 'Testing & Tooling',
  stat: 'Craft',
  theme: 9, style: 'cavern', scene: 'forge',
  subject: 'Python tooling, packaging and testing (pytest)',
  tagline: 'Rivers of lava feed the anvils. Nothing leaves this forge untested.',
  quests: [env, pkg, unit, pyt, mock],
  forges: [],
  bosses: [boss('tl-boss', 'The Flaky Colossus', 'Test That Passes on Tuesdays', 'colossus',
    'A giant made of failing builds. It passes when you watch and breaks when you deploy.',
    ['tl-env', 'tl-pkg', 'tl-unit', 'tl-pytest', 'tl-mock'], [
      hard('1', 'How many tests does pytest report?', ['3', '1', '2', '6'], 'One test per parameter set.', '@pytest.mark.parametrize("n", [1, 2, 3])\ndef test_positive(n):\n    assert n > 0'),
      hard('2', 'What is printed for this module, run with pytest -s?', ['setup test teardown', 'setup teardown test', 'test setup teardown', 'test'], 'Code before yield is setup, after it is teardown.', 'import pytest\n\n@pytest.fixture\ndef res():\n    print("setup", end=" ")\n    yield 1\n    print("teardown", end=" ")\n\ndef test_x(res):\n    print("test", end=" ")'),
      hard('3', 'In app/billing.py: `from app.gateway import charge`. To mock charge in billing tests, patch:', ['"app.billing.charge"', '"app.gateway.charge"', '"charge"', '"billing.gateway"'], 'from-imports copy the name into billing\'s namespace.'),
      hard('4', 'What do the three calls return?', ['1, then 2, then the third call raises RuntimeError', 'The list [1, 2, RuntimeError] each time', 'None three times', '1 every time'], 'An iterable side_effect returns its items one by one, and raises the exceptions in it.', 'from unittest.mock import Mock\nm = Mock(side_effect=[1, 2, RuntimeError("boom")])\nm(); m(); m()'),
      hard('5', 'Tests pass locally but fail in CI with "ModuleNotFoundError: app". Most likely?', ['The CI environment doesn\'t install the project / dependencies (or run from the right root)', 'pytest is broken', 'Python can\'t import in CI', 'The test is too long'], 'Install the package in editable mode (pip install -e .) or configure pythonpath.'),
      hard('6', 'A test randomly fails ~1 in 20 runs. A common root cause?', ['Shared state or order-dependence between tests (or timing/network)', 'Too many asserts', 'Using pytest instead of unittest', 'Comments in the code'], 'Isolate state, freeze time, and mock the network.'),
      hard('7', 'You add a dependency but your teammate gets a different sub-dependency version. Fix?', ['Commit and install from a lock file (poetry.lock / uv.lock / pinned requirements)', 'Tell them to try again', 'Use the latest of everything', 'Delete the venv weekly'], 'Lock files give reproducible environments.'),
      hard('8', 'What does a `--cov-fail-under=80` gate in CI do?', ['Fails the build if total coverage drops below 80%', 'Runs only 80% of tests', 'Makes tests 80% faster', 'Skips 20% of files'], 'It\'s a guardrail. Still review what is actually tested.'),
    ])],
};
