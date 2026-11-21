import type { Region } from './types';
import { mc, hard, camp, boss } from './dsl';

const S = 'specialist' as const;

const oop = camp('ds-oop', 'Coupling Golem', 'OOP concepts, coupling and cohesion, layered architecture, inheritance vs composition', ['OOP concepts', 'Coupling and cohesion', 'Layered architecture basics', 'Inheritance vs composition'], 'golem', [
  'Encapsulation, abstraction, inheritance, polymorphism, and how Python does them (duck typing, ABCs, Protocols)',
  'Low coupling / high cohesion and why they matter',
  'Composition over inheritance ("has-a" vs "is-a")',
  'Layered architecture: presentation/API → service/business → data access',
], [
  mc('1', 'Encapsulation means:', ['Bundling data with the methods that use it and hiding internal details behind an interface', 'Using many classes', 'Inheriting everything', 'Writing comments'], 'Python uses conventions (_private) and properties rather than strict access modifiers.'),
  mc('2', 'High cohesion means:', ['A module or class has one focused purpose and its parts belong together', 'Many dependencies between modules', 'Using global variables', 'Large files'], 'Aim for high cohesion and low coupling.'),
  mc('3', 'Low coupling means:', ['Modules depend on each other as little as possible, through narrow interfaces', 'Modules share global state', 'Every class imports every other', 'No functions'], 'Low coupling makes change and testing easier.'),
  mc('4', 'Prefer composition over inheritance because:', ['It\'s more flexible: behaviour is assembled from parts instead of locked into a deep hierarchy', 'Inheritance is illegal in Python', 'Composition is faster to execute', 'It removes the need for classes'], 'A Car has an Engine; it isn\'t one.'),
  mc('5', 'Polymorphism in Python is often achieved via:', ['Duck typing: any object with the right methods works', 'Only interfaces declared with implements', 'Function overloading by type', 'Macros'], 'typing.Protocol lets type checkers verify duck typing.'),
  mc('6', 'A typical layered backend:', ['API layer (routes) → service layer (business logic) → repository / data access layer', 'Repository → service → routes, each calling the layer above', 'One file per endpoint with SQL inline', 'Frontend → Database directly'], 'Each layer depends only on the layer below.'),
  mc('7', 'This class creates its own `PostgresClient()` inside `__init__`. The problem?', ['Tight coupling: it\'s hard to swap or test; inject the dependency instead', 'Nothing', 'It\'s too short', 'Postgres needs async'], 'Dependency injection is what FastAPI\'s Depends gives you.'),
  mc('8', 'Define an abstract interface in Python:', ['Subclass abc.ABC with @abstractmethod (or use typing.Protocol)', 'interface Foo {}', 'class Foo(interface)', 'Not possible'], 'ABCs raise an error if a subclass misses a method.'),
]);

const solid = camp('ds-solid', 'SOLID Sentinel', 'SOLID and GRASP principles', ['SOLID', 'GRASP'], 'imp', [
  'Single responsibility, Open/closed, Liskov substitution, Interface segregation, Dependency inversion, with Python examples',
  'GRASP: Information Expert, Creator, Controller, Low Coupling, High Cohesion, Polymorphism, Pure Fabrication, Indirection, Protected Variations',
  'Spotting violations in real code',
], [
  mc('1', 'Single Responsibility Principle:', ['A class should have one reason to change', 'A class should have one method', 'Use one file per project', 'Only one developer per class'], 'Example: don\'t mix report formatting with database access.'),
  mc('2', 'Open/Closed Principle:', ['Open for extension, closed for modification: add behaviour without editing existing code', 'Files should be open source', 'Classes can\'t be changed ever', 'Always close files'], 'Strategies, plugins and polymorphism enable it.'),
  mc('3', 'Liskov Substitution Principle:', ['Subtypes must be usable wherever the base type is expected without breaking behaviour', 'Subclasses must override every method', 'Use lists instead of tuples', 'Avoid inheritance'], 'The classic violation: Square inheriting from Rectangle with independent setters.'),
  mc('4', 'Interface Segregation Principle:', ['Clients shouldn\'t depend on methods they don\'t use: prefer small, focused interfaces', 'One huge interface for everything', 'Interfaces must be in separate repos', 'Never use interfaces'], 'Split a fat Printer-Scanner-Fax interface into separate ones.'),
  mc('5', 'Dependency Inversion Principle:', ['High-level modules depend on abstractions, not on concrete low-level details', 'Low-level modules import high-level ones', 'Invert all if statements', 'Dependencies must be installed globally'], 'Your service depends on a UserRepository protocol, not on Postgres directly.'),
  mc('6', 'GRASP "Information Expert":', ['Give a responsibility to the class that has the information needed to fulfil it', 'Let the most senior developer decide', 'Put all logic in a manager class', 'Store info in globals'], 'Order.total() belongs on Order, which has the order lines.'),
  mc('7', 'GRASP "Controller":', ['An object that receives system events/requests and delegates the work (like a route handler or use-case class)', 'A game controller', 'The database driver', 'A CSS class'], 'Keep controllers thin.'),
  mc('8', 'GRASP "Pure Fabrication":', ['An invented class (not a domain concept) created to keep cohesion high and coupling low, e.g. a Repository', 'Fake test data', 'A deprecated class kept for compatibility', 'Generated code'], 'Not everything must model the real world.'),
], S);

const gof = camp('ds-gof', 'Pattern Phantom', 'GoF design patterns, antipatterns and UML basics', ['GoF patterns', 'Antipatterns', 'UML overview'], 'imp', [
  'Creational (Factory, Builder, Singleton), structural (Adapter, Decorator, Facade, Proxy) and behavioural (Strategy, Observer, Command, Iterator) patterns, Pythonic versions',
  'Antipatterns: God object, spaghetti code, golden hammer, premature optimization, copy-paste programming',
  'UML class diagram notation: inheritance, composition, aggregation, association',
], [
  mc('1', 'The simplest Pythonic Singleton:', ['A module-level instance (modules are imported once)', 'A metaclass for every class', 'A global counter', 'Inheritance from Singleton'], 'Python modules are natural singletons.'),
  mc('2', 'Strategy pattern in Python is often just:', ['Passing a function (or callable) to choose the behaviour', 'A huge if/elif chain', 'Subclassing int', 'A database table'], 'sorted(key=...) is the Strategy pattern.'),
  mc('3', 'Observer pattern:', ['Subscribers get notified when a subject changes (like RxJS Observables or event emitters)', 'A class that watches files only', 'A logging library', 'A UML diagram'], 'You know it from Angular: subscribe().'),
  mc('4', 'Adapter pattern:', ['Wraps an object so its interface matches what a client expects', 'Adds behaviour dynamically', 'Creates objects', 'Caches results'], 'Wrapping a legacy SOAP client behind a clean Python interface.'),
  mc('5', 'Factory pattern:', ['Encapsulates object creation so callers don\'t depend on concrete classes', 'Builds Docker images', 'Deletes objects', 'Copies objects'], 'Example: get_storage(settings) returns S3Storage or LocalStorage.'),
  mc('6', 'GoF Decorator pattern vs Python @decorators:', ['Both add behaviour by wrapping; the GoF one wraps objects at runtime, Python\'s wraps functions/classes at definition', 'Identical in every way', 'Unrelated concepts', 'Python decorators only work on classes'], 'The same idea at different levels.'),
  mc('7', 'A "God object" antipattern is:', ['One class that knows and does far too much', 'An abstract base class', 'A well-tested module', 'A singleton logger'], 'Split it by responsibility.'),
  mc('8', 'In a UML class diagram, a hollow triangle arrow means:', ['Inheritance / generalization', 'Composition', 'Dependency', 'Aggregation'], 'Filled diamond: composition. Hollow diamond: aggregation.'),
], S);

const algo = camp('ds-algo', 'Big-O Basilisk', 'Big O notation and the cost of common operations', ['"Big O" notation basics', 'Value of "Big O" for typical algorithms'], 'snake', [
  'What Big O measures (growth rate), dropping constants, worst vs average case',
  'Typical complexities: O(1), O(log n), O(n), O(n log n), O(n²)',
  'Costs of Python operations: list/dict/set operations, sorting (Timsort), binary search (bisect)',
  'Space complexity basics',
], [
  mc('1', 'Average time to look up a key in a dict:', ['O(1)', 'O(n)', 'O(log n)', 'O(n²)'], 'Hash tables give constant time on average.'),
  mc('2', 'Binary search on a sorted list:', ['O(log n)', 'O(n)', 'O(1)', 'O(n log n)'], 'It halves the search space each step (the bisect module).'),
  mc('3', 'Python\'s sorted() (Timsort) worst case:', ['O(n log n)', 'O(n²)', 'O(n)', 'O(log n)'], 'It\'s O(n) on already-sorted data.'),
  mc('4', 'Two nested loops over the same list of n items:', ['O(n²)', 'O(2n)', 'O(n)', 'O(log n)'], 'Often fixable with a set or dict: O(n).'),
  mc('5', '`x in my_list` vs `x in my_set`:', ['O(n) vs O(1) average', 'Both O(1)', 'Both O(n)', 'O(1) vs O(n)'], 'Convert to a set when you test membership repeatedly.'),
  mc('6', 'list.append vs list.insert(0, x):', ['Amortized O(1) vs O(n)', 'Both O(1)', 'O(n) vs O(1)', 'Both O(n²)'], 'Use collections.deque for fast operations at both ends.'),
  mc('7', 'Why is O(2n + 10) written as O(n)?', ['Big O describes growth: constants and lower-order terms are dropped', 'It\'s a mistake', 'Because n is always 1', 'To save space'], 'O(n² + n) becomes O(n²).'),
  mc('8', 'Space complexity of making a full copy of a list:', ['O(n)', 'O(1)', 'O(log n)', 'O(n²)'], 'Generators can keep memory at O(1) for streaming.'),
]);

const arch = camp('ds-arch', 'Microservice Hydra', 'Architecture: MVC/MVT, SOA, EDA, multi-tier, microservices, bounded contexts, UML diagrams', ['MVC, MVP, MVT', 'SOA', 'EDA', 'Multi-tier architecture', 'Inter-process communication in microservices', 'Event-driven data management for microservices', 'Bounded context and microservices design', 'UML diagrams'], 'imp', [
  'MVC / MVP / MVT (Django) and where SPAs (Angular) fit',
  'Multi-tier architecture; SOA vs microservices',
  'Microservice communication: synchronous (REST/gRPC) vs asynchronous messaging; event-driven architecture',
  'Data per service, sagas, event sourcing/CQRS; DDD bounded contexts; UML sequence and component diagrams',
], [
  mc('1', 'Django\'s MVT stands for:', ['Model–View–Template (Django\'s "view" plays the controller role)', 'Many-Views-Together', 'Model–Validation–Test', 'Module–Version–Tag'], 'In MVC terms, Django views are controllers and templates are views.'),
  mc('2', 'In an event-driven architecture:', ['Producers emit events; consumers react asynchronously, so services are decoupled', 'Every call is a synchronous HTTP request', 'There is one shared database table', 'Events are only for UIs'], 'Kafka, RabbitMQ, SQS/SNS are common brokers.'),
  mc('3', 'Synchronous vs asynchronous microservice communication:', ['Sync (REST/gRPC) waits for a reply; async (messages/events) doesn\'t, which improves resilience', 'Identical', 'Async means faster CPUs', 'Sync is always wrong'], 'Synchronous call chains spread failures and add latency.'),
  mc('4', 'A "bounded context" (DDD) is:', ['A boundary within which a domain model and its terms are consistent; often one service per context', 'A Python scope', 'A firewall rule', 'A Docker network'], '"Customer" can mean different things in billing and in support.'),
  mc('5', 'Distributed transactions across microservices are usually handled with:', ['Sagas: a sequence of local transactions with compensating actions', 'One global database lock', 'Two-phase commit everywhere', 'They are not needed'], 'Each service owns its own data.'),
  mc('6', 'CQRS means:', ['Separating the write model (commands) from the read model (queries)', 'Caching queries in Redis', 'A SQL dialect', 'Code review standards'], 'Often paired with event sourcing (storing events as the source of truth).'),
  mc('7', 'A three-tier architecture:', ['Presentation (client) tier, application (server) tier, data (database) tier', 'Three microservices', 'Three databases', 'Three servers behind a load balancer'], 'Your Angular app + FastAPI + Postgres is classic three-tier.'),
  mc('8', 'Which UML diagram shows interactions between objects over time?', ['Sequence diagram', 'Class diagram', 'Deployment diagram', 'Use case diagram'], 'Class diagrams show structure; deployment diagrams show nodes.'),
], 'expert');

export const design: Region = {
  id: 'design',
  name: 'The Architect\'s Bloomwood',
  subtitle: 'Design & Algorithms',
  stat: 'Design',
  theme: 10, style: 'wild', scene: 'bloomwood',
  subject: 'software design, architecture and algorithms',
  tagline: 'Golden blossoms drift over pale stone paths, every branch pruned by principles older than any language.',
  quests: [oop, solid, gof, algo, arch],
  forges: [],
  bosses: [boss('ds-boss', 'Solidra', 'Blade of the Five Principles', 'knight-red',
    'She refactors her enemies mid-fight. Every blow has a single responsibility.',
    ['ds-oop', 'ds-solid', 'ds-gof', 'ds-algo', 'ds-arch'], [
      hard('1', 'Which principle does this violate?', ['Single Responsibility', 'Liskov Substitution', 'Interface Segregation', 'None'], 'Calculating, persisting and emailing are three reasons to change.', 'class Invoice:\n    def total(self): ...\n    def save_to_db(self): ...\n    def send_email(self): ...'),
      hard('2', 'Which principle is violated if `ReadOnlyFile(File).write()` raises NotImplementedError?', ['Liskov Substitution', 'Open/Closed', 'Single Responsibility', 'DRY'], 'Code expecting a File can\'t safely use the subclass.'),
      hard('3', 'Which pattern is this?', ['Strategy', 'Singleton', 'Adapter', 'Observer'], 'Interchangeable algorithms selected at runtime.', 'def checkout(cart, pricing):\n    return pricing(cart)\n\ncheckout(cart, black_friday_pricing)'),
      hard('4', 'Complexity of this function?', ['O(n²)', 'O(n)', 'O(log n)', 'O(n log n)'], 'Each `in seen` on a list is O(n), inside an O(n) loop. A set makes it O(n).', 'def dupes(items):\n    seen = []\n    for x in items:\n        if x in seen:\n            return True\n        seen.append(x)\n    return False'),
      hard('5', 'The order service calls payment, stock and email services synchronously; if email is down, orders fail. Better design?', ['Publish an OrderPlaced event; email consumes it asynchronously', 'Retry email forever inside the request', 'Merge all services into one', 'Remove emails'], 'Async events decouple non-critical work.'),
      hard('6', 'Which applies Dependency Inversion?', ['class OrderService: def __init__(self, repo: OrderRepository) (an abstract Protocol)', 'class OrderService: self.db = PostgresDB() inside', 'import psycopg in the controller', 'Global DB connection'], 'Depend on an abstraction and inject the implementation.'),
      hard('7', 'You need to call a legacy XML API through a clean `PaymentGateway.charge()` interface. Pattern?', ['Adapter', 'Observer', 'Builder', 'Iterator'], 'An adapter translates one interface into another.'),
      hard('8', 'Find a value in a sorted list of 1,000,000 items. Best approach?', ['bisect (binary search): about 20 comparisons', 'Loop through all items', 'Sort it again first', 'Convert to a string'], 'log₂(1,000,000) ≈ 20.'),
    ])],
};
