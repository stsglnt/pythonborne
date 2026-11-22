// The Fogbound Wharf: the network and the browser's data. HTTP, REST and GraphQL, real-time,
// CORS, web security, auth, and storage.
import type { Region } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const http = camp('wp-http', 'The Status Crier', 'HTTP: methods, status codes, headers, caching and versions', ['HTTP(S) basic overview', 'HTTP deeply: headers, methods, status codes', 'MIME types', 'HTTP/2', 'DNS', 'OSI model overview'], 'slime', [
  'Methods and their semantics: GET, POST, PUT, PATCH, DELETE; safe and idempotent',
  'Status code families: 2xx, 3xx, 4xx, 5xx and common ones (201, 204, 304, 401 vs 403, 404, 409, 422, 429, 500, 503)',
  'Headers: Content-Type, Accept, Authorization, Cache-Control, ETag, Location',
  'HTTP/2 multiplexing, HTTP/3 over QUIC; DNS resolution; OSI layers in broad strokes',
], [
  mc('1', 'Which methods are idempotent?', ['GET, PUT and DELETE', 'POST only', 'POST and PATCH', 'None'], 'Repeating an idempotent request leaves the server in the same state. POST usually creates something new each time.'),
  mc('2', '401 vs 403:', ['401 = not authenticated (who are you?); 403 = authenticated but not allowed', 'They are the same', '403 = not logged in', '401 = server error'], 'A logged-in user hitting an admin endpoint gets 403.'),
  mc('3', 'What does a 304 Not Modified response mean?', ['The cached copy is still valid (after a conditional request with ETag/If-None-Match)', 'The resource was deleted', 'Redirect forever', 'The server is down'], 'It saves bandwidth: no body is sent.'),
  mc('4', 'What does `Cache-Control: no-store` tell the browser?', ['Don\'t keep any copy of this response', 'Cache it forever', 'Revalidate every time but keep a copy', 'Only cache on CDNs'], 'no-cache means "store, but revalidate before use"; no-store forbids storing.'),
  mc('5', 'Main gain of HTTP/2 over HTTP/1.1:', ['Multiplexing many requests over one connection (plus header compression)', 'It is plain text', 'No TLS', 'Larger cookies'], 'HTTP/3 runs over QUIC (UDP) to avoid head-of-line blocking at the TCP level.'),
  mc('6', 'Which header tells the server what format you want back?', ['Accept', 'Content-Type', 'Origin', 'Host'], 'Content-Type describes the body you are sending.'),
  mc('7', 'A successful POST that created a resource should return…', ['201 Created, often with a Location header', '200 with an empty body only', '204 always', '302'], '204 No Content fits updates and deletes with no body.'),
  mc('8', 'What does DNS do?', ['Resolves a domain name to an IP address', 'Encrypts traffic', 'Compresses responses', 'Stores cookies'], 'Browsers, the OS and resolvers cache answers according to TTL.'),
]);

const rest = camp('wp-rest', 'The Resource Clerk', 'REST, GraphQL, JSON and the Fetch API', ['REST: understanding, principles, architecture, designing URIs', 'GraphQL: understanding, clients', 'GraphQL vs REST', 'Fetch API, AbortController', 'JSON vs XML, AJAX'], 'snake', [
  'REST: resources as nouns, HTTP methods as verbs, stateless, cacheable',
  'URI design: /users/42/orders, plural nouns, filtering via query params, versioning',
  'GraphQL: one endpoint, client chooses fields, queries vs mutations, over/under-fetching',
  'fetch: res.ok, JSON parsing, AbortController, and that fetch only rejects on network errors',
], [
  mc('1', 'Which URI is the most RESTful for "orders of user 42"?', ['GET /users/42/orders', 'GET /getOrdersForUser?id=42', 'POST /users/orders/get', 'GET /orders_user_42'], 'Nouns for resources, the HTTP method as the verb.'),
  mc('2', 'Does `fetch()` reject when the server returns 404?', ['No; it resolves with res.ok === false. It only rejects on network failure (or abort)', 'Yes, every non-200 rejects', 'Only for 500', 'It throws synchronously'], 'Always check res.ok (or res.status) before res.json().'),
  mc('3', 'Main selling point of GraphQL for a frontend:', ['The client asks for exactly the fields it needs, across related data, in one request', 'It removes the need for a server', 'Automatic HTTP caching for every query', 'It is always faster than REST'], 'Trade-offs: harder HTTP caching, query cost control, more tooling.'),
  mc('4', 'What does "stateless" mean in REST?', ['Each request carries everything needed; the server keeps no client session between requests', 'The server has no database', 'Responses never change', 'Clients can\'t log in'], 'Auth tokens travel with each request instead of server-side session state.'),
  mc('5', 'How do you cancel a fetch?', ['Pass signal from an AbortController, then call controller.abort()', 'fetch.cancel()', 'Throw inside then()', 'You can\'t'], 'The promise rejects with an AbortError.'),
  mc('6', 'GraphQL: writing data is done with…', ['A mutation', 'A query', 'A subscription', 'A fragment'], 'Queries read, mutations write, subscriptions push updates.'),
  mc('7', 'Over-fetching means…', ['The endpoint returns much more data than the screen needs', 'Making too many requests', 'Fetching from too many servers', 'A cache miss'], 'Under-fetching means you need several round-trips to assemble one screen.'),
  mc('8', 'Filtering a collection in REST usually looks like…', ['GET /products?category=lamps&sort=price', 'GET /products/filter/lamps/sort/price', 'POST /products/search for every read', 'GET /lamps-products-by-price'], 'Query parameters filter, sort and paginate a collection.'),
]);

const realtime = camp('wp-realtime', 'The Bell on the Buoy', 'Polling, WebSockets, Server-Sent Events and WebRTC', ['Short/long polling', 'WebSockets', 'WS vs polling', 'Server-Sent Events', 'WebRTC'], 'imp', [
  'Short polling, long polling and their costs',
  'WebSockets: full-duplex over one upgraded connection; reconnection and heartbeats',
  'Server-Sent Events: server → client over HTTP, auto-reconnect, text only',
  'WebRTC: peer-to-peer audio/video/data, needs signalling and STUN/TURN',
], [
  mc('1', 'Server pushes notifications one way only, over plain HTTP, with automatic reconnect. Best fit:', ['Server-Sent Events (EventSource)', 'WebSocket', 'Short polling every 100 ms', 'WebRTC'], 'SSE is simpler than WebSockets when the client doesn\'t need to send messages on the same channel.'),
  mc('2', 'How does a WebSocket connection start?', ['An HTTP request with Upgrade: websocket, answered with 101 Switching Protocols', 'A separate TCP port with no HTTP at all', 'A DNS lookup only', 'A POST request that stays open'], 'After the handshake both sides can send frames at any time.'),
  mc('3', 'Long polling is…', ['A request the server holds open until there is news (or a timeout), then the client asks again', 'Polling every hour', 'A WebSocket variant', 'A caching header'], 'It works everywhere but ties up connections.'),
  mc('4', 'WebRTC sends data…', ['Peer to peer between browsers, after a signalling step to exchange connection info', 'Always through your web server', 'Only as text', 'Only on localhost'], 'STUN discovers public addresses; TURN relays when direct paths fail.'),
  mc('5', 'Why send heartbeats (ping/pong) over a WebSocket?', ['To detect dead connections and keep proxies from closing idle ones', 'To compress data', 'To authenticate', 'They are required by HTTP/2'], 'Reconnect with backoff when a heartbeat is missed.'),
  mc('6', 'Chat app where both sides send messages constantly. Best fit:', ['WebSocket', 'SSE', 'Short polling', 'Static JSON files'], 'Full-duplex, low overhead per message.'),
  mc('7', 'A downside of short polling every second:', ['Lots of empty requests and up to a second of delay', 'It can\'t carry JSON', 'Browsers block it', 'It needs WebRTC'], 'Fine for rare updates; wasteful for real-time ones.'),
  mc('8', 'What does the browser\'s EventSource do when the connection drops?', ['Reconnects automatically (respecting a retry hint) and can resume with Last-Event-ID', 'Gives up', 'Switches to WebSocket', 'Reloads the page'], 'Built-in reconnection is a key SSE advantage.'),
], S);

const cors = camp('wp-cors', 'The Customs Officer of Origins', 'Same-origin policy, CORS and cookies', ['Same-origin policy', 'CORS understanding', 'CORS in depth: preflight, simple requests', 'Tokens and cookies'], 'golem', [
  'Origin = scheme + host + port; the same-origin policy limits reading cross-origin responses',
  'CORS headers: Access-Control-Allow-Origin, -Methods, -Headers, -Credentials',
  'Preflight OPTIONS requests and when they happen (non-simple methods/headers)',
  'Cookies: HttpOnly, Secure, SameSite (Lax, Strict, None), domain and path',
], [
  mc('1', 'Are `https://app.ward.io` and `https://api.ward.io` the same origin?', ['No, the host differs', 'Yes, same domain', 'Only with cookies', 'Only on port 443'], 'Scheme, host and port must all match.'),
  mc('2', 'Who enforces CORS?', ['The browser, based on headers the server sends', 'The server only, by rejecting requests', 'The firewall', 'DNS'], 'curl ignores CORS. The server just declares which origins may read its responses.'),
  mc('3', 'When does the browser send a preflight OPTIONS request?', ['For non-simple requests, e.g. PUT/DELETE, JSON content type, or custom headers like Authorization', 'For every request', 'Only for GET', 'Only on HTTP/1.0'], 'The server must answer with the allowed methods and headers.'),
  mc('4', 'Sending cookies to another origin with fetch requires…', ['credentials: "include" on the request and Access-Control-Allow-Credentials: true with a specific (non-*) origin', 'Nothing special', 'Access-Control-Allow-Origin: * alone', 'A preflight header'], 'Credentialed responses can\'t use the * wildcard.'),
  mc('5', 'What does `HttpOnly` on a cookie do?', ['JavaScript can\'t read it (document.cookie), which limits theft through XSS', 'Sends it only over HTTP, not HTTPS', 'Makes it expire on close', 'Blocks it cross-site'], 'Secure means HTTPS only; SameSite controls cross-site sending.'),
  mc('6', '`SameSite=Lax` (the browser default) means the cookie is sent…', ['On same-site requests and top-level navigations, but not on cross-site subrequests such as fetch or images', 'Never', 'On every request', 'Only on POST'], 'This default blocks most CSRF attacks.'),
  mc('7', 'A dev server at localhost:4200 calls an API at localhost:3000. CORS error. The cleanest dev fix:', ['Use the dev server proxy (proxy.conf.json) or enable CORS for that origin on the API', 'Disable browser security', 'Switch to JSONP', 'Use http instead of https'], 'In production, serve both behind one origin or configure CORS properly.'),
  mc('8', 'Does CORS protect your server from receiving cross-origin requests?', ['No; it controls whether the browser lets the page read the response', 'Yes, it blocks them at the server', 'Only for POST', 'Only with HTTPS'], 'Server-side protection (auth, CSRF tokens, SameSite) is still needed.'),
], S);

const sec = camp('wp-security', 'The Masked Intruder', 'Web security: XSS, CSRF, CSP and friends', ['Basic web-app security', 'Vulnerabilities: XSS, SQL injection, CSRF, remote file inclusion', 'Content Security Policy, X-Content-Type-Options, X-Frame-Options', 'SSDLC'], 'imp', [
  'XSS (stored, reflected, DOM) and output encoding; Angular sanitisation and bypassSecurityTrust*',
  'CSRF and defences: SameSite cookies, CSRF tokens',
  'Content Security Policy to restrict script sources; nonces',
  'Clickjacking (frame-ancestors / X-Frame-Options), X-Content-Type-Options: nosniff',
  'SQL injection (parameterised queries), secure SDLC',
], [
  mc('1', 'What is XSS?', ['An attacker gets their script to run in other users\' browsers on your site', 'Overloading the server', 'Stealing the database file', 'A CSS bug'], 'It can steal tokens, act as the user or rewrite the page.'),
  mc('2', 'How does Angular protect you from XSS by default?', ['It treats bound values as untrusted and sanitises/escapes them in templates', 'It blocks all scripts', 'It encrypts the DOM', 'It doesn\'t'], 'bypassSecurityTrustHtml switches that off: only use it for content you fully trust.'),
  mc('3', 'CSRF tricks a logged-in user\'s browser into…', ['Sending an unwanted request to your site with their cookies attached', 'Revealing its password', 'Running a script on your page', 'Downloading malware'], 'Defences: SameSite cookies, CSRF tokens, checking Origin.'),
  mc('4', 'What does a Content Security Policy do?', ['Tells the browser which sources of scripts, styles, images etc. are allowed', 'Encrypts content', 'Validates forms', 'Caches assets'], 'A strict CSP with nonces stops most injected scripts from running.'),
  mc('5', 'How do you prevent clickjacking?', ['Content-Security-Policy: frame-ancestors (or X-Frame-Options) to stop other sites framing your pages', 'Disable right click', 'Use HTTPS only', 'Minify JavaScript'], 'Clickjacking hides your page in an invisible frame under a decoy.'),
  mc('6', 'What does `X-Content-Type-Options: nosniff` prevent?', ['The browser guessing (sniffing) a different content type, e.g. running an upload as script', 'Caching', 'Cookies', 'CORS'], 'Serve files with the correct Content-Type.'),
  mc('7', 'The fix for SQL injection:', ['Parameterised queries / prepared statements', 'Escaping quotes by hand', 'Hiding the error messages', 'Client-side validation'], 'Never build SQL by string concatenation with user input.'),
  mc('8', 'Where should input validation that matters for security happen?', ['On the server (client-side validation is only for user experience)', 'Only in the browser', 'In CSS', 'In the URL'], 'Anyone can bypass the frontend and call your API directly.'),
], S);

const auth = camp('wp-auth', 'The Keeper of Keys', 'Authentication, OAuth/OIDC, JWT, TLS and encryption', ['Authorization and authentication', 'OAuth, OpenID', 'JWT', 'How SSL/TLS works', 'Public and private keys', 'Symmetric vs asymmetric encryption', 'Auth0, PassportJS'], 'golem', [
  'Authentication (who you are) vs authorisation (what you may do)',
  'OAuth 2.0 for delegated access; OIDC adds identity (ID token); Authorization Code flow with PKCE for SPAs',
  'JWT structure (header.payload.signature), signed not encrypted, expiry and refresh tokens',
  'Where to keep tokens: memory, HttpOnly cookies, trade-offs of localStorage',
  'TLS handshake, certificates, symmetric vs asymmetric crypto',
], [
  mc('1', 'Which OAuth flow should a browser SPA use today?', ['Authorization Code with PKCE', 'Implicit flow', 'Password grant', 'Client credentials'], 'The implicit flow is deprecated; PKCE protects the code exchange without a client secret.'),
  mc('2', 'Can anyone read a JWT\'s payload?', ['Yes, it is only base64url-encoded; the signature proves integrity, not secrecy', 'No, it is encrypted', 'Only the server', 'Only with the private key'], 'Never put secrets in a JWT payload.'),
  mc('3', 'OAuth 2.0 vs OpenID Connect:', ['OAuth delegates access (access tokens); OIDC adds authentication (ID token, user info)', 'They are the same', 'OIDC replaces HTTPS', 'OAuth is only for mobile'], '"Sign in with Google" is OIDC on top of OAuth.'),
  mc('4', 'Risk of keeping tokens in localStorage:', ['Any XSS can read them', 'They expire immediately', 'They are sent with every request automatically', 'localStorage is encrypted'], 'HttpOnly cookies hide tokens from JS (but need CSRF protection); in-memory tokens vanish on reload.'),
  mc('5', 'TLS uses asymmetric crypto mainly to…', ['Authenticate the server (certificate) and agree on a shared session key, then switch to fast symmetric encryption', 'Encrypt every byte with RSA', 'Compress data', 'Replace DNS'], 'Symmetric ciphers (AES, ChaCha20) carry the actual traffic.'),
  mc('6', 'Why short-lived access tokens plus a refresh token?', ['A stolen access token is useful only briefly; refresh tokens can be rotated and revoked', 'To make login slower', 'Because JWTs can\'t last longer', 'For SEO'], 'Rotate refresh tokens and detect reuse.'),
  mc('7', 'Authorisation is…', ['Deciding what an authenticated user is allowed to do', 'Checking a password', 'Encrypting data', 'Issuing certificates'], 'Authentication first, then authorisation on every protected action (on the server).'),
  mc('8', 'With asymmetric keys, which key signs a JWT (RS256) and which verifies it?', ['The private key signs; anyone with the public key can verify', 'The public key signs', 'The same shared secret does both', 'Neither, JWTs aren\'t signed'], 'HS256 uses one shared secret for both, so every verifier could also forge tokens.'),
], X);

const storage = camp('wp-storage', 'The Cellar-Keeper', 'Browser storage and data basics', ['Local: Web Storage, IndexedDB, File System, Cookies', 'SQL vs NoSQL', 'Indexing in DB', 'Database transactions', 'DB caching', 'Normalization and denormalization'], 'snake', [
  'localStorage vs sessionStorage vs cookies vs IndexedDB vs Cache API',
  'Service workers for offline support and caching strategies',
  'SQL vs NoSQL, indexes, transactions, caching, normalisation: what a frontend senior should know',
], [
  mc('1', 'localStorage vs sessionStorage:', ['localStorage persists until cleared; sessionStorage lasts for one tab session', 'They are identical', 'sessionStorage is shared across tabs', 'localStorage clears on reload'], 'Both are synchronous, string-only and roughly 5 MB per origin.'),
  mc('2', 'Storing thousands of structured records offline in the browser:', ['IndexedDB', 'Cookies', 'sessionStorage', 'A global variable'], 'IndexedDB is asynchronous, transactional and indexable. Libraries like Dexie make it friendlier.'),
  mc('3', 'Which storage is sent to the server automatically with requests?', ['Cookies', 'localStorage', 'IndexedDB', 'The Cache API'], 'Keep cookies small: they ride along on every matching request.'),
  mc('4', 'A service worker can…', ['Intercept network requests to serve cached responses (offline, cache-first strategies)', 'Access the DOM directly', 'Run without HTTPS in production', 'Replace the server'], 'Angular\'s @angular/service-worker generates one from a config.'),
  mc('5', 'Why does a database index speed up reads?', ['It keeps a sorted structure (often a B-tree) so lookups don\'t scan the whole table', 'It caches the whole table in RAM', 'It compresses rows', 'It removes duplicates'], 'The cost: slower writes and more storage.'),
  mc('6', 'A transaction guarantees…', ['A group of changes succeeds or fails as one unit (ACID)', 'Faster queries', 'Encryption', 'Automatic backups'], 'Transfer money: debit and credit must both happen or neither.'),
  mc('7', 'Document (NoSQL) vs relational:', ['Documents nest related data with a flexible schema; relational tables normalise data and join it with SQL', 'NoSQL can\'t store JSON', 'Relational DBs have no schema', 'They are the same'], 'Choose by access patterns and consistency needs.'),
  mc('8', 'Denormalising data means…', ['Duplicating some data to make reads faster, at the cost of harder updates', 'Splitting tables to remove duplication', 'Deleting indexes', 'Encrypting columns'], 'Normalisation removes duplication; read-heavy systems often denormalise on purpose.'),
], S);

export const wharfRegion: Region = {
  id: 'wp-wharf',
  name: 'The Fogbound Wharf',
  subtitle: 'Web Services, Security and Data',
  stat: 'Network',
  theme: 17, style: 'wild', scene: 'wharf',
  subject: 'The web platform: HTTP, APIs, real-time, CORS, security, auth and browser storage',
  tagline: 'Ships come in out of the fog carrying requests. Most are honest. Some carry something that wants to run in your page.',
  quests: [http, rest, realtime, cors, sec, auth, storage],
  forges: [{
    id: 'wp-forge', name: 'The Dockside Anvil', x: 0, y: 0,
    challenges: [
      { id: 'wf-qs', lang: 'js', title: 'Charting the Query', prompt: 'Write `parseQuery(qs)` that turns a query string into an object. Repeated keys become arrays. Decode values (+ means space).\n\nparseQuery("?q=gas+lamp&tag=a&tag=b") → { q: "gas lamp", tag: ["a", "b"] }',
        starter: 'function parseQuery(qs) {\n  \n}\n',
        tests: 'assert(eq(parseQuery("?q=gas+lamp&tag=a&tag=b"), { q: "gas lamp", tag: ["a", "b"] }), "basic");\nassert(eq(parseQuery(""), {}), "empty");\nassert(eq(parseQuery("name=J%C3%B3zef"), { name: "Józef" }), "decodes percent-encoding");',
        hint: 'new URLSearchParams(qs) handles the decoding. Loop over its entries and turn repeated keys into arrays.',
        solution: 'function parseQuery(qs) {\n  const out = {};\n  for (const [k, v] of new URLSearchParams(qs)) {\n    if (k in out) out[k] = [].concat(out[k], v);\n    else out[k] = v;\n  }\n  return out;\n}\n' },
      { id: 'wf-jwt', lang: 'js', title: 'Reading the Seal', prompt: 'Write `jwtPayload(token)` that returns the decoded payload object of a JWT (the middle part, base64url-encoded JSON). Don\'t verify the signature: this is only for reading claims like exp on the client.\n\nThen write `isExpired(token, nowSeconds)` that is true when payload.exp <= nowSeconds.',
        starter: 'function jwtPayload(token) {\n  \n}\n\nfunction isExpired(token, nowSeconds) {\n  \n}\n',
        tests: 'const b64url = obj => btoa(JSON.stringify(obj)).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");\nconst t = b64url({ alg: "HS256" }) + "." + b64url({ sub: "42", exp: 1000, name: "Bo?>" }) + ".sig";\nassert(jwtPayload(t).sub === "42" && jwtPayload(t).name === "Bo?>", "decodes base64url");\nassert(isExpired(t, 1000) === true && isExpired(t, 999) === false, "exp check");',
        hint: 'Take token.split(".")[1], replace - with + and _ with /, pad with = to a multiple of 4, then JSON.parse(atob(...)).',
        solution: 'function jwtPayload(token) {\n  let part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");\n  while (part.length % 4) part += "=";\n  return JSON.parse(atob(part));\n}\n\nfunction isExpired(token, nowSeconds) {\n  return jwtPayload(token).exp <= nowSeconds;\n}\n' },
      { id: 'wf-retry', lang: 'js', title: 'Patient Moorings', prompt: 'Write `retry(fn, times)` where fn returns a promise. Call fn; if it rejects, try again, up to `times` retries in total. Resolve with the first success, or reject with the last error.',
        starter: 'async function retry(fn, times) {\n  \n}\n',
        tests: 'let n = 0;\nconst flaky = async () => { n++; if (n < 3) throw new Error("fail " + n); return "ok"; };\nassert(await retry(flaky, 5) === "ok" && n === 3, "succeeds on the third try");\nlet m = 0;\nlet err = null;\ntry { await retry(async () => { m++; throw new Error("nope " + m); }, 2); } catch (e) { err = e; }\nassert(err && err.message === "nope 3" && m === 3, "1 try + 2 retries, rejects with the last error");',
        hint: 'A for loop from 0 to times (inclusive): try { return await fn(); } catch (e) { last = e; } then throw last.',
        solution: 'async function retry(fn, times) {\n  let last;\n  for (let i = 0; i <= times; i++) {\n    try { return await fn(); }\n    catch (e) { last = e; }\n  }\n  throw last;\n}\n' },
    ],
  }],
  bosses: [boss('wp-boss', 'The Harbormaster of the Preflight', 'Asker of Every Origin', 'knight-storm',
    'At the end of the longest pier, a drowned harbormaster stops every ship and asks where it came from. Answer wrongly and your cargo is never unloaded.',
    ['wp-http', 'wp-rest', 'wp-realtime', 'wp-cors', 'wp-security', 'wp-auth', 'wp-storage'], [
      hard('h1', 'What is logged when the server answers 500?', ['"ok?" false', 'An error from catch', '"ok?" true', 'Nothing'], 'fetch resolves for any HTTP response; only network failures reject.', 'fetch("/api/x")\n  .then(r => console.log("ok?", r.ok))\n  .catch(() => console.log("network error"));', S),
      hard('h2', 'Which request triggers a CORS preflight?', ['fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" } })', 'A plain GET with no custom headers', 'A form POST with Content-Type text/plain', 'An <img> tag'], 'PUT and a JSON content type are both non-simple.', undefined, S),
      hard('h3', 'This server response is rejected by the browser. Why?', ['Credentialed requests can\'t use Access-Control-Allow-Origin: *', 'Methods are missing', 'The origin must be lowercase', 'Credentials need HTTP/2'], 'Echo the exact allowed origin and add Vary: Origin.', 'Access-Control-Allow-Origin: *\nAccess-Control-Allow-Credentials: true', X),
      hard('h4', 'An Angular template shows a user bio with `[innerHTML]="bio"`. A bio contains `<img src=x onerror=alert(1)>`. What happens?', ['Angular sanitises it: the onerror handler is stripped', 'The alert pops up', 'The whole bio is hidden', 'Angular throws'], 'Only bypassSecurityTrustHtml would let it through.', undefined, S),
      hard('h5', 'Decoding a JWT header gives `{ "alg": "none" }`. A backend that accepts it…', ['Accepts unsigned, forgeable tokens: always pin the expected algorithm', 'Is fine, alg is informational', 'Encrypts the token', 'Throws automatically'], 'The classic JWT pitfall; libraries let you whitelist algorithms.', undefined, X),
      hard('h6', 'Two requests: `GET /items` with ETag "v7", then the same GET sends If-None-Match: "v7" and nothing changed. Response?', ['304 Not Modified with no body', '200 with the same body', '204', '412'], 'Conditional requests save bandwidth.', undefined, S),
      hard('h7', 'Why is the OAuth implicit flow (token in the URL fragment) discouraged for SPAs?', ['Tokens leak via history, logs and referrers, and there is no code exchange to protect them; use Authorization Code + PKCE', 'It is too slow', 'It needs a backend', 'Browsers block fragments'], 'PKCE binds the code to the client that started the flow.', undefined, X),
      order('h8', 'Order the steps of Authorization Code with PKCE in a SPA.', ['Generate a random code_verifier and its code_challenge', 'Redirect to the authorization server with the code_challenge', 'User logs in and consents', 'Redirect back to the app with an authorization code', 'Exchange the code plus the code_verifier for tokens', 'Call the API with the access token'], 'The verifier never leaves the app until the token exchange, so a stolen code is useless.', X),
    ], 240, 33)],
};
