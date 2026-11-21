import type { Region } from './types';
import { mc, hard, camp, boss } from './dsl';

const http = camp('ws-http', 'Courier Specter', 'Web services, client-server, HTTP and JSON', ['What is a web service', 'JSON', 'HTTP overview', 'Client server architecture'], 'imp', [
  'What a web service is: machine-to-machine communication over a network',
  'Client-server architecture and HTTP as a stateless request/response protocol',
  'The anatomy of an HTTP message: request line, headers, empty line, body',
  'JSON data types and rules; Content-Type and Accept headers',
], [
  mc('1', 'What is a web service?', ['Software that exposes functionality over a network via standard protocols (usually HTTP) for other programs', 'A website with CSS', 'A browser extension', 'A database engine'], 'Your Angular app calling /api/users is a client consuming a web service.'),
  mc('2', 'HTTP is "stateless". What does that mean?', ['Each request is independent; the server keeps no memory of earlier requests by default', 'It can\'t carry data', 'Connections never close', 'It can\'t use cookies'], 'State is layered on top with cookies, tokens or sessions.'),
  mc('3', 'In client-server architecture, who starts the communication?', ['The client sends requests; the server responds', 'The server pushes first', 'Both at random', 'A load balancer'], 'WebSockets and SSE later allow server push over a connection the client opened.'),
  mc('4', 'Which is NOT a JSON value type?', ['date', 'string', 'number', 'null'], 'JSON has object, array, string, number, boolean and null. Dates travel as strings (usually ISO 8601).'),
  mc('5', 'Why is `{\'name\': \'Bo\'}` invalid JSON?', ['JSON requires double quotes around strings and keys', 'Keys can\'t be strings', 'Braces are wrong', 'It\'s missing a trailing comma'], 'JSON also allows no comments and no trailing commas.'),
  mc('6', 'What does Python\'s `json.dumps({"ok": None, "n": True})` produce?', ['\'{"ok": null, "n": true}\'', '\'{"ok": None, "n": True}\'', '\'{ok: null}\'', 'TypeError'], 'None becomes null, True becomes true.'),
  mc('7', 'What separates the HTTP headers from the body?', ['An empty line (CRLF CRLF)', 'A semicolon', 'The word BODY', 'Nothing, the body comes first'], 'Request line, headers, blank line, then the optional body.'),
  mc('8', 'The client wants JSON back. Which header says so?', ['Accept: application/json', 'Content-Type: application/json', 'Want: json', 'Format: json'], 'Content-Type describes the body being sent. Accept describes what the client wants back.'),
]);

const methods = camp('ws-methods', 'Verb Gargoyle', 'HTTP request methods and status codes', ['HTTP request methods', 'HTTP status codes'], 'golem', [
  'GET, POST, PUT, PATCH, DELETE, HEAD, OPTIONS: semantics, safety and idempotency',
  'Status code classes 1xx–5xx and the common ones (200, 201, 204, 301/302/307, 304, 400, 401, 403, 404, 409, 422, 429, 500, 503)',
  'Choosing the right code for API responses',
], [
  mc('1', 'Which methods are "safe" (shouldn\'t change server state)?', ['GET, HEAD, OPTIONS', 'POST, PUT', 'DELETE, PATCH', 'All of them'], 'Safe methods can be cached and prefetched without side effects.'),
  mc('2', 'Which method is NOT idempotent?', ['POST', 'PUT', 'DELETE', 'GET'], 'Sending the same POST twice can create two resources.'),
  mc('3', 'PUT vs PATCH:', ['PUT replaces the whole resource; PATCH applies a partial update', 'They are identical', 'PATCH creates, PUT deletes', 'PUT is only for files'], 'With PUT, missing fields are typically reset.'),
  mc('4', 'A POST created a new user. Best response?', ['201 Created with a Location header', '200 OK with an empty body', '204 No Content', '302 Found'], 'The Location header points at /users/42.'),
  mc('5', 'A DELETE succeeded and there\'s nothing to return:', ['204 No Content', '404 Not Found', '201 Created', '500'], '204 means success with no body.'),
  mc('6', '4xx vs 5xx:', ['4xx: the client made an error; 5xx: the server failed', '4xx: success; 5xx: redirects', 'Both mean the network is down', '4xx is for HTTPS only'], '400 is a malformed request, 404 a missing resource, 500 an unhandled server error.'),
  mc('7', 'The client sends too many requests. Which status?', ['429 Too Many Requests (often with Retry-After)', '409', '403', '503'], 'Rate limiters return 429.'),
  mc('8', 'A cached resource hasn\'t changed (conditional GET with If-None-Match):', ['304 Not Modified', '200 OK', '204', '301 Moved Permanently'], 'ETags let clients skip re-downloading unchanged data.'),
]);

const rest = camp('ws-rest', 'REST Revenant', 'REST, the Richardson maturity model and HATEOAS', ['REST', 'Richardson maturity model', 'Hypermedia/HATEOAS'], 'imp', [
  'REST constraints: client-server, stateless, cacheable, uniform interface, layered system',
  'Resource-oriented URL design: nouns, plural collections, nesting, query parameters for filtering and pagination',
  'Richardson maturity levels 0–3 and HATEOAS',
  'API versioning strategies',
], [
  mc('1', 'Which is a REST architectural constraint?', ['Statelessness', 'Always use XML', 'Use only POST', 'One endpoint per app'], 'The others are client-server, cacheable, uniform interface and layered system (plus optional code on demand).'),
  mc('2', 'Which URL is the most RESTful for one user?', ['GET /users/42', 'GET /getUser?id=42', 'POST /user/get/42', 'GET /users/get-42-now'], 'URLs name resources (nouns); HTTP methods are the verbs.'),
  mc('3', 'Richardson maturity Level 2 means:', ['Resources plus proper HTTP verbs and status codes', 'One URL, everything is POST', 'Hypermedia links in responses', 'GraphQL'], 'Level 0: a single endpoint (the "swamp of POX"). Level 1: resources. Level 2: verbs. Level 3: hypermedia.'),
  mc('4', 'What is HATEOAS?', ['Responses include links describing what the client can do next', 'A JSON schema format', 'An authentication method', 'A caching header'], 'For example, an order response includes links to "cancel" or "pay".'),
  mc('5', 'Orders of user 42, RESTfully:', ['GET /users/42/orders', 'GET /orders-of-user-42', 'POST /getOrders', 'GET /orders?action=byUser&do=42'], 'Nest a resource when it belongs to its parent.'),
  mc('6', 'Page 2 of products, 20 per page:', ['GET /products?page=2&limit=20', 'GET /products/page/2/limit/20', 'POST /products/page2', 'GET /products2'], 'Query parameters handle filtering, sorting and pagination.'),
  mc('7', 'Which is a common API versioning strategy?', ['URL prefix /v1/... (or a header / media type)', 'Renaming the domain every release', 'Never versioning', 'Using different HTTP verbs per version'], 'URL prefixes are the simplest and most visible option.'),
  mc('8', 'REST vs RPC style:', ['REST models resources; RPC models actions/procedures (e.g. /createInvoice)', 'They are the same', 'RPC can\'t use HTTP', 'REST requires WebSockets'], 'gRPC and JSON-RPC are RPC style. Both styles are valid; REST is common for public APIs.'),
]);

const auth = camp('ws-auth', 'Token Thief', 'Authentication: HTTP auth, SSO, OAuth 2.0, OIDC and JWT', ['HTTP Auth', 'SSO', 'OAuth', 'Json web tokens'], 'imp', [
  'Basic and Bearer authentication via the Authorization header',
  'JWT structure (header.payload.signature), signing, expiry, and what NOT to put in it',
  'OAuth 2.0 (delegated authorization) vs OpenID Connect (authentication); the Authorization Code + PKCE flow',
  'SSO with an identity provider; access tokens vs refresh tokens',
], [
  mc('1', 'HTTP Basic auth sends:', ['base64(user:password) in the Authorization header: encoding, not encryption, so HTTPS is required', 'An encrypted password', 'A JWT', 'A cookie only'], 'Anyone who sees the header can decode the credentials.'),
  mc('2', 'How is a bearer token usually sent?', ['Authorization: Bearer <token>', 'Token: <token> in the URL', 'X-Password header', 'In the request body of a GET'], 'Avoid putting tokens in URLs: they end up in logs and browser history.'),
  mc('3', 'What are the three parts of a JWT?', ['header.payload.signature (base64url-encoded)', 'user.password.salt', 'iss.aud.exp', 'key.value.hash'], 'The signature covers the header and payload.'),
  mc('4', 'Is a JWT payload secret?', ['No, anyone can decode it; the signature only prevents tampering', 'Yes, it is encrypted', 'Only the exp claim is secret', 'Only over HTTPS'], 'Never put passwords or secrets in a JWT. Always verify the signature and the exp claim.'),
  mc('5', 'OAuth 2.0 vs OpenID Connect:', ['OAuth 2.0 grants delegated authorization; OIDC adds authentication (ID token, user identity)', 'They are competitors doing the same thing', 'OIDC is for databases', 'OAuth is only for Google'], '"Log in with Google" is OIDC built on top of OAuth 2.0.'),
  mc('6', 'Recommended OAuth flow for an Angular SPA or mobile app:', ['Authorization Code with PKCE', 'Implicit flow', 'Resource Owner Password', 'Client Credentials'], 'The implicit flow is deprecated. Client Credentials is for server-to-server calls.'),
  mc('7', 'What is SSO?', ['Single sign-on: one login at an identity provider grants access to multiple apps', 'Server-side optimization', 'A single static origin', 'A password manager'], 'Examples: Okta, Microsoft Entra ID (formerly Azure AD), Keycloak.'),
  mc('8', 'Why pair a short-lived access token with a refresh token?', ['Limits the damage of a leaked access token while avoiding constant re-login', 'It makes requests faster', 'Refresh tokens replace HTTPS', 'Access tokens can\'t expire'], 'Store refresh tokens carefully (httpOnly cookies on the web).'),
]);

const api = camp('ws-api', 'Contract Scribe', 'API contracts and architectures: SOAP, OpenAPI/Swagger, SOA and ROA', ['SOAP', 'OpenAPI/Swagger', 'SOA', 'ROA'], 'golem', [
  'SOAP: XML envelopes, WSDL contracts, WS-* standards; when you still meet it',
  'OpenAPI: describing REST APIs in YAML/JSON, Swagger UI, code generation, design-first vs code-first',
  'Service-oriented architecture (SOA) vs resource-oriented architecture (ROA)',
], [
  mc('1', 'What is SOAP?', ['An XML-based messaging protocol with envelopes and a WSDL contract', 'A JSON format', 'A REST framework', 'A CSS methodology'], 'You still meet it in banking, government and legacy enterprise systems.'),
  mc('2', 'What does WSDL describe?', ['A SOAP service\'s operations, messages and endpoints', 'A database schema', 'A Docker image', 'CSS styles'], 'Clients generate stubs from the WSDL.'),
  mc('3', 'What is the OpenAPI Specification?', ['A machine-readable (YAML/JSON) description of a REST API', 'A Python library', 'A replacement for HTTP', 'An OAuth flow'], 'Swagger UI renders it as interactive docs. FastAPI generates it automatically.'),
  mc('4', 'What is an OpenAPI spec useful for besides docs?', ['Generating client SDKs (e.g. a TypeScript client for Angular), mocks and contract tests', 'Speeding up the database', 'Compressing responses', 'Nothing else'], 'Generated clients keep the frontend in sync with backend models.'),
  mc('5', 'Design-first vs code-first:', ['Design-first writes the spec before the code; code-first generates the spec from code (like FastAPI)', 'Design-first means CSS first', 'Code-first has no docs', 'They are the same'], 'Design-first helps when several teams agree on a contract up front.'),
  mc('6', 'What is SOA?', ['An architecture of reusable services communicating over a network, often via an enterprise service bus', 'A single monolith', 'A frontend framework', 'A file format'], 'Microservices evolved from SOA ideas, with smaller, independently deployable services.'),
  mc('7', 'What is ROA (resource-oriented architecture)?', ['Designing systems around addressable resources manipulated with uniform methods, like REST', 'A real-time OS', 'A routing algorithm', 'An ORM'], 'ROA is basically REST principles applied as an architecture.'),
  mc('8', 'SOAP vs REST in one line:', ['SOAP: strict contract, XML, built-in WS-* standards; REST: lighter, uses HTTP semantics, usually JSON', 'SOAP is newer', 'REST requires XML', 'SOAP can\'t do authentication'], 'Pick REST for most new public APIs. SOAP only when integration demands it.'),
]);

const transport = camp('ws-transport', 'Socket Phantom', 'Transport: HTTPS/TLS, HTTP/1.1 vs HTTP/2, WebSockets, gRPC and CORS', ['HTTPS', 'HTTPv1 vs HTTPv2', 'WebSockets', 'gRPC'], 'slime', [
  'HTTPS = HTTP over TLS: confidentiality, integrity, server authentication',
  'HTTP/1.1 vs HTTP/2 (multiplexing, binary frames, header compression) and HTTP/3 (QUIC)',
  'WebSockets (full duplex), Server-Sent Events, gRPC (HTTP/2 + Protocol Buffers)',
  'CORS from the backend side: what the browser enforces and which headers the server sends',
], [
  mc('1', 'What does HTTPS add to HTTP?', ['TLS: encryption, integrity and server authentication via certificates', 'Compression only', 'Faster DNS', 'Automatic authentication of users'], 'TLS stops eavesdropping and tampering, and proves you\'re talking to the real server.'),
  mc('2', 'The key improvement of HTTP/2 over HTTP/1.1:', ['Multiplexing many requests over one connection (binary framing, header compression)', 'It uses XML', 'It removes headers', 'It requires WebSockets'], 'HTTP/1.1 needed several connections to avoid head-of-line blocking.'),
  mc('3', 'HTTP/3 runs on:', ['QUIC over UDP', 'TCP only', 'WebSockets', 'FTP'], 'QUIC avoids TCP\'s head-of-line blocking and speeds up connection setup.'),
  mc('4', 'What is a WebSocket?', ['A persistent full-duplex connection started via an HTTP Upgrade handshake', 'A REST endpoint', 'A cookie', 'A type of JWT'], 'ws:// and wss:// URLs are used for chat, live dashboards and games.'),
  mc('5', 'What is gRPC?', ['An RPC framework using HTTP/2 and Protocol Buffers, with code generation and streaming', 'A GraphQL client', 'A Python web server', 'A REST maturity level'], 'It\'s great for service-to-service calls. Browsers need gRPC-Web.'),
  mc('6', 'Server pushes live notifications one way to the browser over plain HTTP:', ['Server-Sent Events (SSE)', 'SOAP', 'gRPC', 'FTP'], 'SSE is simpler than WebSockets when you only need server-to-client messages.'),
  mc('7', 'Your Angular app on :4200 calls an API on :8000 and the browser blocks it (CORS). Who fixes it?', ['The API server, by returning Access-Control-Allow-Origin (e.g. FastAPI\'s CORSMiddleware)', 'The frontend, with a header', 'The user, in browser settings', 'The database'], 'CORS is enforced by browsers based on the response headers the server sends.'),
  mc('8', 'What is a CORS "preflight"?', ['An OPTIONS request the browser sends first for non-simple requests', 'A DNS lookup', 'A TLS handshake', 'A cached GET'], 'Custom headers like Authorization or JSON bodies trigger preflights.'),
]);

export const webServices: Region = {
  id: 'web-services',
  name: 'The Gilded Citadel',
  subtitle: 'Web Services',
  stat: 'Protocol',
  theme: 5, style: 'castle', scene: 'golden',
  subject: 'web services, HTTP and APIs',
  tagline: 'Golden domes and endless couriers. Every message here obeys the protocol.',
  quests: [http, methods, rest, auth, api, transport],
  forges: [],
  bosses: [boss('ws-boss', 'Restorius', 'Herald of Status Codes', 'knight-gold',
    'The gatekeeper of the citadel. He answers every request, but rarely with 200.',
    ['ws-http', 'ws-methods', 'ws-rest', 'ws-auth', 'ws-api', 'ws-transport'], [
      hard('1', 'A client retries POST /payments after a timeout and the customer is charged twice. Best fix?', ['Support an Idempotency-Key header so repeats return the original result', 'Switch to GET', 'Return 500 on every retry', 'Disable retries in HTTP'], 'Payment APIs (Stripe, for example) store the key and the first response.'),
      hard('2', 'The token\'s exp has passed. What should the API return?', ['401 Unauthorized (with WWW-Authenticate: Bearer)', '403 Forbidden', '404', '200 with an error message'], '401 means "authenticate again". The client can use its refresh token.'),
      hard('3', 'A logged-in user tries to delete someone else\'s order. Response?', ['403 Forbidden (or 404 to hide that it exists)', '401 Unauthorized', '400 Bad Request', '201'], 'They are authenticated but not authorized.'),
      hard('4', 'Two clients update the same document; the second sends an outdated version (If-Match ETag mismatch). Response?', ['412 Precondition Failed (or 409 Conflict)', '200 and overwrite', '204', '301'], 'Optimistic concurrency control prevents lost updates.'),
      hard('5', 'Which request is safe AND idempotent?', ['GET /reports/7', 'POST /reports', 'PATCH /reports/7', 'DELETE /reports/7'], 'DELETE is idempotent but not safe. POST is neither.'),
      hard('6', 'A live auction page needs instant updates in both directions. Best fit?', ['WebSockets', 'Polling a SOAP endpoint', 'SSE for both directions', 'Bigger Cache-Control'], 'SSE is one-way. WebSockets are full duplex.'),
      hard('7', 'Which design reaches Richardson Level 3?', ['GET /orders/9 returns data plus links like {"pay": "/orders/9/payment"}', 'POST /api with an action field', 'GET /orders/9 returning 200 for errors', 'Using only XML'], 'Hypermedia controls tell the client what it can do next.'),
      hard('8', 'Why should an access token never sit in a URL query string?', ['URLs end up in logs, browser history and Referer headers', 'URLs can\'t contain dots', 'It breaks JSON', 'Query strings are encrypted differently'], 'Send it in the Authorization header instead.'),
    ])],
};
