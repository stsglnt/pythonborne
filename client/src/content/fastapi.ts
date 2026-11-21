import type { Region } from './types';
import { mc, hard, camp, boss } from './dsl';

const S = 'specialist' as const;

const basics = camp('fa-basics', 'Router Hound', 'FastAPI basics: structure, config, routing, errors, OpenAPI', ['Framework basic concepts: project structure, configuration, development server, Open API, template engines', 'Routing: basics, redirects, errors handlers'], 'imp', [
  'Creating an app, path operations (@app.get/post...), path and query parameters with type conversion',
  'Running the dev server (fastapi dev / uvicorn --reload); /docs, /redoc, /openapi.json',
  'Project structure with APIRouter and include_router; configuration with pydantic-settings',
  'HTTPException, custom exception handlers, RedirectResponse',
], [
  mc('1', 'With `@app.get("/items/{item_id}")` and `def read(item_id: int)`, what does FastAPI do?', ['Parses item_id from the path, converts it to int and validates it', 'Passes it as a string always', 'Reads it from the JSON body', 'Ignores the type hint'], 'Type hints drive parsing, validation and the OpenAPI docs.'),
  mc('2', 'A function parameter that isn\'t in the path and is a simple type becomes:', ['A query parameter (?q=...)', 'A header', 'A path parameter', 'A cookie'], 'Give it a default to make it optional: q: str | None = None.'),
  mc('3', 'Run the dev server with auto-reload:', ['fastapi dev main.py (or uvicorn main:app --reload)', 'python -m fastapi build', 'npm start', 'flask run'], 'Use fastapi run (no reload) or uvicorn with workers in production.'),
  mc('4', 'Where are the interactive docs by default?', ['/docs (Swagger UI) and /redoc', '/swagger.html only', '/api/help', 'There are none'], 'The raw schema lives at /openapi.json.'),
  mc('5', 'How do you split routes into feature modules?', ['APIRouter per module, then app.include_router(router, prefix="/users", tags=["users"])', 'One giant main.py', 'A new FastAPI() app per route', 'Blueprints'], 'Routers keep large apps organized, like Angular feature modules.'),
  mc('6', 'Return a 404 from an endpoint:', ['raise HTTPException(status_code=404, detail="Item not found")', 'return 404', 'abort(404)', 'print("404")'], 'FastAPI turns it into a JSON error response.'),
  mc('7', 'Handle your own DomainError globally:', ['@app.exception_handler(DomainError) returning a JSONResponse', 'try/except in every endpoint', 'sys.excepthook', 'Middleware is the only way'], 'Map domain errors to HTTP responses in one place.'),
  mc('8', 'Recommended way to read config from environment variables:', ['pydantic-settings BaseSettings (typed, validated, .env support)', 'Hardcode values', 'os.environ everywhere unvalidated', 'A global JSON file committed to git'], 'Wrap it in a cached get_settings() dependency.'),
], S);

const pyd = camp('fa-pyd', 'Pydantic Sentinel', 'Request parsing and response serialization with Pydantic', ['REST implementation: request parsing, response serialization'], 'golem', [
  'Pydantic models for request bodies; nested models and lists',
  'Validation errors (422) and Field constraints',
  'response_model and status_code; separating input/output schemas',
  'Pydantic v2 API: model_dump, model_validate, field_validator',
], [
  mc('1', 'An endpoint parameter typed as a Pydantic BaseModel is read from:', ['The JSON request body', 'The query string', 'Headers', 'Cookies'], 'Simple types become query params. Models become the body.'),
  mc('2', 'The client sends a body with a wrong type. FastAPI responds with:', ['422 Unprocessable Content with details of each error', '500', '200 with nulls', '404'], 'The error lists the location, message and type for every field.'),
  mc('3', 'What does `response_model=UserOut` do?', ['Validates and filters the output to UserOut\'s fields (e.g. hides password_hash)', 'Validates the request', 'Changes the status code', 'Creates a DB table'], 'Using separate In and Out schemas is a key safety habit.'),
  mc('4', 'Require price > 0 and name max 50 chars:', ['price: float = Field(gt=0); name: str = Field(max_length=50)', 'price: positive float', '@validate(price>0)', 'assert in the endpoint only'], 'Constraints also appear in the OpenAPI schema.'),
  mc('5', 'An optional field with default None (3.10+ syntax):', ['nickname: str | None = None', 'nickname?: str', 'nickname: Optional', 'nickname = str or None'], 'Without a default, the field is required (even if it can be None).'),
  mc('6', 'Convert a Pydantic v2 model to a dict:', ['model.model_dump()', 'model.to_dict()', 'model.as_dict()', 'model.json_dict()'], 'v1\'s .dict() still works but is deprecated. Other renames: .json() became .model_dump_json(), parse_obj became model_validate.'),
  mc('7', 'Make a POST endpoint return 201 by default:', ['@app.post("/items", status_code=201)', 'return 201, item', 'response.code = 201 always', 'It always returns 201'], 'You can also use status.HTTP_201_CREATED.'),
  mc('8', 'A body containing a list of items:', ['items: list[Item] inside the model', 'items: Item[]', 'items: Array<Item>', 'Not possible'], 'Nested models validate recursively.'),
], S);

const di = camp('fa-di', 'Dependency Djinn', 'Dependency injection, middleware and best practices', ['Framework best practices', 'Middleware (hooks)'], 'imp', [
  'Depends(): reusable dependencies, sub-dependencies, per-request caching',
  'Dependencies with yield for setup/teardown (DB sessions)',
  'Middleware (@app.middleware("http"), CORSMiddleware) and their order',
  'async def vs def endpoints, project layout, separating schemas from ORM models',
], [
  mc('1', 'What does `db: Session = Depends(get_db)` do?', ['FastAPI calls get_db for each request and injects its result', 'Imports get_db once', 'Creates a global session', 'Validates the body'], 'It\'s the same idea as Angular\'s DI, configured with function parameters.'),
  mc('2', 'In a dependency that uses `yield`, when does the code after yield run?', ['After the response is sent (cleanup, e.g. closing the DB session)', 'Before the endpoint', 'Never', 'At app startup'], 'The perfect pattern for opening and closing resources.'),
  mc('3', 'Two dependencies in one request both depend on get_db. How many times does it run?', ['Once: dependency results are cached per request by default', 'Twice', 'Once per app lifetime', 'Zero'], 'Use Depends(get_db, use_cache=False) to opt out.'),
  mc('4', 'Swap the real DB for a fake one in tests:', ['app.dependency_overrides[get_db] = fake_get_db', 'Monkeypatch the database driver', 'Edit main.py during tests', 'Not possible'], 'Overrides are DI\'s superpower in tests.'),
  mc('5', 'Add a header to every response:', ['@app.middleware("http") async def add_header(request, call_next): response = await call_next(request) ...', 'Edit every endpoint', 'A Pydantic validator', 'A database trigger'], 'Middleware wraps every request and response (logging, timing, headers).'),
  mc('6', 'Allow your Angular dev server (localhost:4200) to call the API:', ['app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:4200"], ...)', 'Disable HTTPS', 'Add the origin header in Angular', 'Use JSONP'], 'Be specific with origins in production.'),
  mc('7', 'An endpoint calls a sync DB library (blocking). How should you declare it?', ['def (FastAPI runs it in a threadpool)', 'async def (it will block the event loop)', 'Either, there\'s no difference', 'lambda'], 'Only use async def when everything inside is awaitable.'),
  mc('8', 'A good habit for larger apps:', ['Separate Pydantic schemas from ORM models, and group routers/services by feature', 'Return ORM objects with every field', 'Put all logic in main.py', 'Avoid type hints'], 'Thin endpoints, logic in services, and DI for wiring.'),
], S);

const auth = camp('fa-auth', 'Gatekeeper Shade', 'User management and authentication in FastAPI', ['User management: authentication'], 'golem', [
  'OAuth2PasswordBearer and OAuth2PasswordRequestForm',
  'Hashing passwords (bcrypt/argon2) and verifying them',
  'Issuing and verifying JWTs; a get_current_user dependency',
  'Authorization checks (roles/scopes) as dependencies; 401 vs 403',
], [
  mc('1', 'What does `OAuth2PasswordBearer(tokenUrl="token")` give you?', ['A dependency that extracts the Bearer token from the Authorization header (and documents it in OpenAPI)', 'A login page', 'A user table', 'Password hashing'], 'It doesn\'t validate the token: your get_current_user does.'),
  mc('2', 'How should passwords be stored?', ['As slow salted hashes (bcrypt/argon2, e.g. via pwdlib or passlib)', 'Plain text', 'base64', 'MD5'], 'Verify by hashing the attempt and comparing, never by decrypting.'),
  mc('3', 'A typical get_current_user dependency:', ['Decodes and verifies the JWT, loads the user, raises 401 if invalid', 'Returns the first user in the DB', 'Reads the password from the query string', 'Creates a new user'], 'Protect endpoints with user = Depends(get_current_user).'),
  mc('4', 'OAuth2PasswordRequestForm expects:', ['Form data (username, password), not JSON', 'A JSON body', 'Query params', 'A JWT'], 'That\'s what the OAuth2 password flow specifies, and Swagger\'s Authorize button uses it.'),
  mc('5', 'Only admins may call DELETE /users/{id}. Clean approach?', ['A dependency like require_role("admin") that raises 403', 'Check the username string in every endpoint', 'Hide the endpoint from the docs', 'Use a different port'], 'Dependencies compose: require_role depends on get_current_user.'),
  mc('6', 'Where does the JWT signing secret come from?', ['Settings loaded from the environment / a secret manager', 'Hardcoded in the repo', 'The client', 'A random value per request'], 'Rotate secrets and keep them out of git.'),
  mc('7', 'Invalid credentials at the token endpoint should return:', ['401 with WWW-Authenticate: Bearer', '200 with {"error": true}', '500', '302 to /login'], 'Keep error messages vague ("Incorrect username or password").'),
  mc('8', 'Which JWT claim limits a token\'s lifetime?', ['exp', 'sub', 'iss', 'jti'], 'sub is usually the user id, iss the issuer, jti a unique token id (useful for revocation).'),
], S);

const orm = camp('fa-orm', 'ORM Wraith', 'ORM with SQLAlchemy: querying, relationships, N+1, transactions, migrations', ['ORM basics: querying, relationships', 'ORM: N + 1 problem, aggregation, transactions, migrations'], 'slime', [
  'SQLAlchemy 2.0 models (Mapped, mapped_column), sessions and select() queries',
  'Relationships with ForeignKey and relationship(); lazy vs eager loading',
  'The N+1 problem and selectinload/joinedload (Django: prefetch_related/select_related)',
  'Aggregation with func, transactions (commit/rollback), migrations with Alembic',
], [
  mc('1', 'What does an ORM do?', ['Maps classes and objects to tables and rows, generating SQL for you', 'Replaces the database', 'Caches HTTP responses', 'Validates JSON'], 'You still need to understand the SQL it generates.'),
  mc('2', 'SQLAlchemy 2.0 style query for a user by email:', ['session.execute(select(User).where(User.email == email)).scalar_one_or_none()', 'User.objects.get(email=email)', 'session.query("SELECT ...")', 'User.find(email)'], 'User.objects is Django\'s API.'),
  mc('3', 'One user has many posts. You need:', ['A ForeignKey on posts.user_id plus relationship() on both models', 'A list column on users', 'Two databases', 'JSON fields only'], 'back_populates links both sides.'),
  mc('4', 'Listing 50 posts and accessing post.author triggers 51 queries. Name and fix?', ['The N+1 problem; eager-load with selectinload/joinedload', 'Deadlock; add a lock', 'Cartesian product; add DISTINCT', 'It\'s fine'], 'joinedload uses a JOIN. selectinload uses a second query with IN, which works well for collections.'),
  mc('5', 'Count users per country with SQLAlchemy:', ['select(User.country, func.count(User.id)).group_by(User.country)', 'len(users) per country in Python always', 'User.count()', 'session.aggregate()'], 'Let the database do the aggregation.'),
  mc('6', 'An error happens halfway through saving an order and its items. What should happen?', ['session.rollback() so nothing is half-saved', 'Commit what worked', 'Ignore it', 'Restart the server'], 'A session per request with commit or rollback keeps data consistent.'),
  mc('7', 'How do you evolve the DB schema safely over time?', ['Alembic migrations (revision --autogenerate, then upgrade head)', 'Drop and recreate tables in production', 'Edit the DB by hand', 'Base.metadata.create_all every deploy'], 'Review autogenerated migrations before running them.'),
  mc('8', 'The matrix says "select_related vs prefetch_related" (Django). SQLAlchemy equivalents?', ['joinedload ≈ select_related; selectinload ≈ prefetch_related', 'They have no equivalent', 'lazy="raise" for both', 'func.count'], 'Same concept: eager loading to avoid N+1.'),
], S);

const test = camp('fa-test', 'Test Client Golem', 'Testing, caching, background and periodic tasks', ['Testing: unit, integration', 'Caching via framework tools', 'Async and Periodic tasks'], 'golem', [
  'TestClient (sync) and httpx.AsyncClient (async) for API tests; dependency overrides',
  'BackgroundTasks vs real task queues (Celery, RQ, arq); periodic jobs (APScheduler, Celery beat, cron)',
  'Caching: HTTP cache headers, Redis caches, lru_cache for settings',
  'Lifespan events for startup/shutdown resources',
], [
  mc('1', 'Simplest API test:', ['client = TestClient(app); assert client.get("/health").status_code == 200', 'Start uvicorn and curl it in a test', 'Call the endpoint function directly only', 'Use Selenium'], 'TestClient (built on httpx) calls the ASGI app in-process.'),
  mc('2', 'Run a slow email send after responding, for a small job:', ['background_tasks.add_task(send_email, to)', 'time.sleep in the endpoint', 'asyncio.run in the endpoint', 'A database trigger'], 'For heavy or retryable work, use a real queue like Celery.'),
  mc('3', 'Run a cleanup job every night at 3:00. FastAPI provides:', ['Nothing built in: use a scheduler (APScheduler, Celery beat) or cron', '@app.cron("0 3 * * *")', 'BackgroundTasks with a loop', 'Middleware'], 'Keep the API process for serving requests.'),
  mc('4', 'Cheap way to avoid re-reading settings on every request:', ['@lru_cache on get_settings()', 'Read the .env file in each endpoint', 'A global mutable dict updated per request', 'Restart the app'], 'A common FastAPI pattern.'),
  mc('5', 'Cache an expensive endpoint\'s result for 60 s across workers:', ['Store it in Redis with a TTL (e.g. fastapi-cache)', 'A Python dict per worker', 'A browser cookie', 'A longer timeout'], 'In-process caches aren\'t shared between workers.'),
  mc('6', 'Test async code paths or async dependencies:', ['httpx.AsyncClient(transport=ASGITransport(app=app)) with the anyio pytest plugin or pytest-asyncio', 'You can\'t test async', 'time.sleep in tests', 'TestClient inside asyncio.run'], 'TestClient is fine for most tests; use AsyncClient when you need an event loop.'),
  mc('7', 'Open a DB connection pool at startup and close it at shutdown:', ['A lifespan async context manager passed to FastAPI(lifespan=...)', 'Open it inside every endpoint', 'At import time with no cleanup', 'A middleware'], 'Code before yield runs at startup, code after it at shutdown.'),
  mc('8', 'Integration test vs unit test for an endpoint:', ['Integration hits the app with a real (test) DB; unit tests isolate logic with fakes', 'They are identical', 'Unit tests need Docker', 'Integration tests never use HTTP'], 'Both matter. Integration tests catch wiring bugs.'),
], S);

const ops = camp('fa-ops', 'Herald of Versions', 'Versioning, i18n, logging, static files, deployment, OpenAPI customization and security', ['REST implementation: versioning, hateoas', 'Internationalization and Localization', 'Logging', 'Static asset management', 'Deployment', 'Customization of Open API', 'Security'], 'imp', [
  'API versioning with routers; static files and templates',
  'Logging setup and structured logs; i18n via Accept-Language',
  'Deployment: fastapi run / uvicorn workers / gunicorn, Docker, reverse proxy, HTTPS',
  'Customizing OpenAPI (title, version, tags, hiding docs) and framework security concerns (CSRF with cookies, clickjacking headers, secrets)',
], [
  mc('1', 'A common way to version a FastAPI app:', ['Mount routers with prefix="/v1" and later "/v2"', 'A new database per version', 'Change the port', 'Versioning isn\'t possible'], 'Header-based versioning works too, but URL prefixes are the most visible.'),
  mc('2', 'Serve files from ./static at /static:', ['app.mount("/static", StaticFiles(directory="static"), name="static")', '@app.get("/static") returning open() results', 'nginx is the only option', 'Put them in the OpenAPI schema'], 'In production a CDN or nginx often serves static assets.'),
  mc('3', 'Server-rendered HTML pages in FastAPI (optional):', ['Jinja2Templates with TemplateResponse', 'React only', 'Pydantic templates', 'It\'s impossible'], 'Most FastAPI apps are pure JSON APIs behind an SPA (like your Angular apps).'),
  mc('4', 'Return messages in the user\'s language:', ['Read the Accept-Language header and use gettext/Babel catalogs', 'Translate in the database', 'Use a different endpoint per language only', 'Ask in a query param always'], 'Format dates and numbers per locale too.'),
  mc('5', 'Production deployment of a FastAPI app typically uses:', ['Several Uvicorn workers (fastapi run --workers 4) in Docker behind a reverse proxy with HTTPS', 'fastapi dev on port 80', 'python main.py with reload', 'The Swagger UI'], 'Scale with multiple workers or containers.'),
  mc('6', 'Disable the public docs in production:', ['FastAPI(docs_url=None, redoc_url=None) (or openapi_url=None)', 'Delete Swagger from pip', 'Return 404 from middleware only', 'Not possible'], 'Set title, version and tags for nicer docs where they stay enabled.'),
  mc('7', 'When does CSRF protection matter for your API?', ['When authentication relies on cookies sent automatically by the browser', 'When using Bearer tokens in headers only', 'Never for APIs', 'Only for GET requests'], 'Mitigate with SameSite cookies and CSRF tokens.'),
  mc('8', 'Good logging practice in an API:', ['Use the logging module (structured, with request ids), never print, and never log secrets', 'print() everything', 'Log full request bodies with passwords', 'No logs in production'], 'Correlate logs across services with a request id from middleware.'),
], 'expert');

export const fastapiRegion: Region = {
  id: 'fastapi',
  name: 'Thunderspire of Routes',
  subtitle: 'FastAPI',
  stat: 'Routing',
  theme: 6, style: 'castle', scene: 'storm',
  subject: 'FastAPI and building Python web APIs',
  tagline: 'A castle wrapped in lightning. Every gate is an endpoint, every guard a dependency.',
  quests: [basics, pyd, di, auth, orm, test, ops],
  forges: [],
  bosses: [boss('fa-boss', 'Routhgar', 'the Patchwork, Lord of Endpoints', 'knight-storm',
    'He stitched a thousand routes into his armour. Each one validates you before you may pass.',
    ['fa-basics', 'fa-pyd', 'fa-di', 'fa-auth', 'fa-orm', 'fa-test', 'fa-ops'], [
      hard('1', 'What does GET /items/abc return?', ['422: "abc" fails int validation', '200 with item_id "abc"', '404', '500'], 'Path params are validated against their type hints.', '@app.get("/items/{item_id}")\ndef read(item_id: int):\n    return {"id": item_id}', S),
      hard('2', 'GET /users/me returns 422. Why?', ['/users/{user_id} is declared first and matches "me", which fails int validation; declare /users/me first', 'me is a reserved word', 'Missing auth', 'Routers can\'t have two GETs'], 'Routes are matched in declaration order.', '@app.get("/users/{user_id}")\ndef get_user(user_id: int): ...\n\n@app.get("/users/me")\ndef me(): ...', S),
      hard('3', 'The endpoint returns a DB user with password_hash. What does the client receive?', ['Only id and email', 'All fields including password_hash', 'A 500 error', 'Nothing'], 'response_model filters the output.', 'class UserOut(BaseModel):\n    id: int\n    email: str\n\n@app.get("/me", response_model=UserOut)\ndef me(user=Depends(get_current_user)):\n    return user  # ORM object with password_hash', S),
      hard('4', 'In what order do these run for one request?', ['open, endpoint, close (close runs after the response is sent)', 'endpoint, open, close', 'open, close, endpoint', 'close, open, endpoint'], 'Code before yield runs first; code after it is cleanup, run after the response by default.', 'def get_db():\n    print("open")\n    yield db\n    print("close")\n\n@app.get("/x")\ndef x(db=Depends(get_db)):\n    print("endpoint")', S),
      hard('5', 'An async endpoint calls requests.get(slow_url). Under load, what happens?', ['All requests on that worker stall: requests is blocking inside async def', 'Nothing, FastAPI makes it async', 'requests becomes faster', 'It raises SyntaxError'], 'Use httpx.AsyncClient, or declare the endpoint with plain def.', undefined, S),
      hard('6', 'Listing 20 orders, then reading order.customer.name for each with lazy loading. How many queries?', ['21 (1 + N)', '1', '2', '20'], 'The N+1 problem. selectinload or joinedload fixes it.', undefined, S),
      hard('7', 'The POST body is {"price": -5} for `price: float = Field(gt=0)`. Response?', ['422 with a "greater than 0" error', '201', '400 from your own code only', '500'], 'Pydantic validates before your code runs.', undefined, S),
      hard('8', 'Test an endpoint without touching the real database:', ['app.dependency_overrides[get_db] = override_get_db, using a test DB / transaction', 'Delete the DB after tests', 'Mock SQL strings', 'Skip DB endpoints'], 'Overrides are the idiomatic FastAPI testing tool.', undefined, S),
    ])],
};
