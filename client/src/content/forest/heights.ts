// Windwhistle Heights: the fourth realm of Hearthwood. Breezy hills, windmills, kites and clouds.
// Shipping and running software (Docker, CI/CD, Kubernetes, observability, the cloud), plus how
// LLMs work and how to use AI coding tools like Claude Code and Codex well.
import type { Region, Boss } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';
import { critter } from './hollow';

const S = 'specialist' as const;

const docker = critter('Bear', camp('wh-docker', 'Barnaby, the Bear Who Packs Crates', 'Docker and CI/CD', ['Images and containers', 'Dockerfile', 'Layers and caching', 'docker compose', 'Continuous integration', 'Continuous delivery'], 'golem', [
  'An image is a read-only template; a container is a running instance of an image',
  'A Dockerfile lists the steps: FROM, COPY, RUN, CMD',
  'Each step is a cached layer: copy dependency files and install them before copying the rest of the code',
  'docker compose starts several containers (app, database, cache) together from one file',
  'CI runs tests on every push; CD ships every change that passes, automatically',
], [
  mc('1', 'What is the difference between an image and a container?', ['An image is the template; a container is a running instance of it', 'They are the same thing', 'A container is a zipped image', 'Images run; containers are stored'], 'Many containers can run from one image.'),
  mc('2', 'Which Dockerfile line sets the base image?', ['FROM python:3.12-slim', 'BASE python', 'IMAGE python:3.12', 'RUN python'], 'Every Dockerfile starts from something.'),
  mc('3', 'Why copy requirements.txt and run pip install before copying the rest of the code?', ['So the install layer stays cached when only the code changes', 'Docker requires that order', 'It makes the image larger', 'To hide the code'], 'Rebuilds then take seconds, not minutes.', undefined, S),
  mc('4', 'What is docker compose for?', ['Running several related containers together, like an app with its database', 'Writing music', 'Compiling Python', 'Signing commits'], 'One docker-compose.yml, one command.'),
  mc('5', 'What does continuous integration (CI) do?', ['Builds and tests every change automatically as it is pushed', 'Deploys only once a year', 'Writes the code for you', 'Backs up laptops'], 'Problems show up minutes after they are made.'),
  mc('6', 'Where should secrets like database passwords live?', ['In environment variables or a secrets manager, never in the image or the repository', 'In the Dockerfile', 'In the README', 'In the image tag'], 'Images and repos get shared; secrets must not travel with them.'),
  mc('7', 'A pipeline runs lint, then tests, then deploy. A test fails. What should happen?', ['The pipeline stops and nothing is deployed', 'It deploys anyway', 'It deletes the tests', 'It retries forever'], 'The pipeline is a safety gate.'),
  mc('8', 'Why prefer a slim base image?', ['Smaller downloads, faster starts and fewer packages that could have vulnerabilities', 'It runs Python 2', 'It has more tools for debugging', 'Docker requires it'], 'Ship only what the app needs.'),
]));

const k8s = critter('YellowsBat', camp('wh-k8s', 'The Windmill Mice', 'Kubernetes', ['Pods', 'Deployments and ReplicaSets', 'Services', 'ConfigMaps and Secrets', 'Probes', 'kubectl'], 'imp', [
  'A Pod is the smallest unit: one or more containers that share network and storage',
  'A Deployment keeps the desired number of Pod replicas running and rolls out new versions',
  'A Service gives a stable name and address in front of changing Pods',
  'ConfigMaps hold settings; Secrets hold sensitive values; both are passed in as env vars or files',
  'Liveness probes restart stuck containers; readiness probes keep traffic away until a Pod is ready',
], [
  mc('1', 'What is the smallest deployable unit in Kubernetes?', ['A Pod', 'A Node', 'A Cluster', 'A Namespace'], 'A Pod wraps one or more containers.'),
  mc('2', 'What does a Deployment do?', ['Keeps the desired number of Pods running and rolls out updates', 'Stores files', 'Builds Docker images', 'Writes logs'], 'You declare the state; Kubernetes makes it so.'),
  mc('3', 'Pods come and go with new IP addresses. How do other apps reach them reliably?', ['Through a Service, which has a stable name and load-balances to the Pods', 'By hard-coding Pod IPs', 'Through the Docker Hub', 'They cannot'], 'Service names resolve through cluster DNS.'),
  mc('4', 'What is a readiness probe for?', ['To send traffic to a Pod only once it is ready to serve', 'To restart the cluster', 'To build the image', 'To delete old Pods'], 'A liveness probe, by contrast, restarts a stuck container.', undefined, S),
  mc('5', 'Which command lists the Pods in the current namespace?', ['kubectl get pods', 'kubectl list pods', 'docker pods', 'k8s show pods'], 'kubectl describe pod <name> shows the details and events.'),
  mc('6', 'Where should an app\'s database password go in Kubernetes?', ['A Secret, mounted as an env var or a file', 'The container image', 'A public ConfigMap', 'The Pod\'s name'], 'Secrets are only base64-encoded by default, so restrict who can read them.', undefined, S),
  mc('7', 'A Pod is in CrashLoopBackOff. What is the first useful step?', ['Read its logs (kubectl logs) and events (kubectl describe)', 'Delete the cluster', 'Add more replicas', 'Wait a week'], 'The container keeps starting and crashing; the logs say why.'),
  mc('8', 'You change replicas: 2 to replicas: 5 in a Deployment and apply it. What happens?', ['Kubernetes starts three more Pods to match the desired state', 'Nothing until you restart the cluster', 'All Pods are deleted', 'It creates five clusters'], 'Declarative: describe the goal, the controller does the rest.'),
], S));

const ops = critter('Fish', camp('wh-ops', 'Kestrel, the Weather-Watcher', 'Observability and the cloud', ['Logs, metrics and traces', 'Alerts', 'Infrastructure as code', 'Managed services', 'Autoscaling', 'Rollbacks'], 'wizard', [
  'Logs tell what happened; metrics show numbers over time; traces follow one request through many services',
  'Alert on symptoms users feel (errors, slow responses), not on every small blip',
  'Infrastructure as code (Terraform, Pulumi, CloudFormation) makes servers reviewable and repeatable',
  'Managed services (a hosted database, a queue) trade some control for far less upkeep',
  'Deploy small changes often, and know how to roll back fast',
], [
  mc('1', 'Which tells you how one slow request travelled through five services?', ['A distributed trace', 'A single log line', 'A CPU graph', 'The README'], 'Traces link the spans of one request.'),
  mc('2', 'What makes a good alert?', ['It fires on something users feel and someone can act on', 'It fires on every warning', 'It fires every hour to be safe', 'It is sent only by email once a month'], 'Noisy alerts get ignored.'),
  mc('3', 'Why write infrastructure as code?', ['Changes are versioned, reviewed and repeatable', 'Servers run faster', 'Clouds forbid the web console', 'It removes the need for backups'], 'terraform plan shows what will change before it does.'),
  mc('4', 'What is a benefit of a managed database service?', ['The provider handles backups, patches and failover', 'It is always free', 'It needs no schema', 'It cannot lose data, ever'], 'You still own your data model and your queries.'),
  mc('5', 'A new release doubles the error rate. The safest first move?', ['Roll back to the last good version, then investigate', 'Wait and see', 'Deploy three more changes on top', 'Turn off monitoring'], 'Restore service first, find the cause second.'),
  mc('6', 'What does autoscaling do?', ['Adds or removes instances based on load', 'Makes code shorter', 'Resizes images', 'Writes tests'], 'In Kubernetes, the HorizontalPodAutoscaler does this for Pods.', undefined, S),
  mc('7', 'Structured logs (JSON with fields) are better than free text because…', ['They are easy to search, filter and count', 'They use fewer characters', 'They hide errors', 'They are required by Python'], 'Filter by user_id or request_id in seconds.'),
  mc('8', 'Metrics like p95 latency mean…', ['95% of requests were faster than this value', 'The average latency', 'The slowest request ever', '95 requests per second'], 'Percentiles show the experience of slower users that averages hide.', undefined, S),
]));

const llm = critter('Spirit2', camp('wh-llm', 'Hoot, the Owl Who Predicts the Next Word', 'How LLMs work', ['Tokens', 'Next-token prediction', 'Context window', 'Temperature', 'Hallucinations', 'Embeddings and RAG'], 'snake', [
  'A large language model reads and writes tokens (pieces of words) and predicts the next one, again and again',
  'The context window is everything it can see at once: instructions, documents and the chat so far',
  'Temperature controls randomness: low is focused, high is varied',
  'Models can state wrong things confidently (hallucinations); give them sources and check the output',
  'Embeddings turn text into vectors so similar meanings sit close together; RAG retrieves relevant text and puts it in the prompt',
], [
  mc('1', 'At heart, what does a large language model do?', ['Predicts the next token, over and over', 'Looks answers up in a database', 'Runs a search engine', 'Copies whole web pages'], 'Writing an answer is a loop of next-token guesses.'),
  mc('2', 'What is a token?', ['A chunk of text, often part of a word, that the model reads and writes', 'A password', 'One whole sentence', 'A single pixel'], 'In English, one token is roughly four characters.'),
  mc('3', 'What is the context window?', ['The amount of text (in tokens) the model can consider at once', 'The browser window', 'The training dataset', 'A chat history saved forever'], 'Long chats and big documents share the same window.'),
  mc('4', 'Lower temperature makes answers…', ['More focused and predictable', 'Longer', 'More creative and random', 'Faster'], 'Good for extraction; higher suits brainstorming.'),
  mc('5', 'A hallucination is when a model…', ['States something false with confidence', 'Refuses to answer', 'Answers slowly', 'Uses emojis'], 'Fluent is not the same as true.'),
  mc('6', 'What does RAG (retrieval-augmented generation) do?', ['Finds relevant documents and puts them in the prompt so answers are grounded', 'Retrains the model on every question', 'Removes the context window', 'Generates images'], 'Fresh, private knowledge without retraining.', undefined, S),
  mc('7', 'Embeddings are useful because…', ['Texts with similar meaning get vectors that are close together', 'They compress files', 'They encrypt prompts', 'They count words'], 'That is how semantic search works.', undefined, S),
  mc('8', 'A model trained a year ago is asked about last week\'s news without tools. It…', ['Cannot know it, and may guess', 'Knows it from its weights', 'Downloads it secretly', 'Always refuses'], 'Give it a search tool or the article.'),
]));

const ai = critter('ButterflyBlue', camp('wh-ai', 'Quill, the Robin With a Robot Friend', 'AI coding tools', ['Claude Code', 'OpenAI Codex', 'Project instruction files (CLAUDE.md, AGENTS.md)', 'Plan first', 'Reviewing AI code', 'Secrets and safety'], 'slime', [
  'Claude Code (Anthropic) and Codex (OpenAI) are coding agents: they read your repository, run commands and edit files',
  'Project instruction files tell the agent your rules: CLAUDE.md for Claude Code, AGENTS.md for Codex and other tools',
  'Ask for a plan before big changes; work in small steps and run the tests after each',
  'Review every diff as if a new teammate wrote it: you are responsible for what you merge',
  'Never paste secrets into prompts; be careful which commands an agent may run on its own',
], [
  mc('1', 'What makes a coding agent like Claude Code or Codex different from a chat window?', ['It can read the repository, run commands and edit files itself', 'It only answers trivia', 'It cannot see code', 'It works only offline'], 'It acts in your project, so give it rules and check its work.'),
  mc('2', 'Which file gives Claude Code your project\'s rules and context at the start of a session?', ['CLAUDE.md', 'package.json', '.gitignore', 'Dockerfile'], 'Keep it short: commands, conventions, gotchas.'),
  mc('3', 'Codex and several other agents read project instructions from…', ['AGENTS.md', 'README.lock', 'agents.yaml in the home folder only', '.codexrc.exe'], 'A shared, plain Markdown convention.'),
  mc('4', 'Before asking an agent for a large refactor, a good habit is…', ['Ask it to explain the code and propose a plan you agree on first', 'Let it change everything at once', 'Turn off the tests', 'Skip version control'], 'Plan, then small steps, then verify.'),
  mc('5', 'The agent says "all tests pass". What do you do?', ['Look at the diff and the test run yourself before merging', 'Merge without looking', 'Delete the tests', 'Ask it if it is sure and merge'], 'You own what ships.'),
  mc('6', 'Why work in small steps with an agent and commit often?', ['Each step is easy to review, test and undo', 'Agents cannot write long files', 'Git requires it', 'It saves electricity'], 'A bad step is one revert away.'),
  mc('7', 'Which is the safest habit with an agent that can run shell commands?', ['Approve risky commands yourself and keep secrets out of prompts and logs', 'Give it production passwords for speed', 'Let it push to main unreviewed', 'Disable all permission checks everywhere'], 'Trust, but keep a hand on the brakes.', undefined, S),
  mc('8', 'An AI suggests a library you have never heard of. Before installing it you…', ['Check it exists, is maintained and is the real package (not a look-alike)', 'Install it straight away', 'Trust the name', 'Copy it into your repo by hand'], 'Models sometimes invent package names; attackers register look-alikes.', undefined, S),
]));

export const heights: Region = {
  id: 'hw-heights',
  name: 'Windwhistle Heights',
  subtitle: 'Shipping, Running, and Thinking Machines',
  stat: 'Breeze',
  theme: 26, style: 'castle', scene: 'heights',
  subject: 'DevOps and Kubernetes (Docker, CI/CD, Kubernetes, observability, cloud), how LLMs work, and using AI coding tools well',
  tagline: 'Up where the wind never stops, windmills turn, kites tug, and every crate that leaves the hill is packed with care.',
  quests: [docker, k8s, ops, llm, ai],
  forges: [{
    id: 'wh-forge', name: 'The Windmill Loft', x: 0, y: 0,
    challenges: [
      { id: 'whf-backoff', title: 'Patience on the Wind', prompt: 'When a call to another service fails, wait longer before each retry (exponential backoff).\n\nWrite `delays(base, attempts, cap)` returning the list of waits in seconds: base, base*2, base*4, … for `attempts` retries, but never more than `cap`.\n\ndelays(1, 5, 10) → [1, 2, 4, 8, 10]',
        starter: 'def delays(base, attempts, cap):\n    pass\n',
        tests: 'assert delays(1, 5, 10) == [1, 2, 4, 8, 10]\nassert delays(0.5, 3, 100) == [0.5, 1.0, 2.0]\nassert delays(3, 0, 10) == []\nassert delays(5, 3, 5) == [5, 5, 5]',
        hint: '[min(cap, base * 2 ** i) for i in range(attempts)]',
        solution: 'def delays(base, attempts, cap):\n    return [min(cap, base * 2 ** i) for i in range(attempts)]\n' },
      { id: 'whf-ready', title: 'Counting the Windmills', prompt: 'Each pod is a dict like {"name": "mill-1", "phase": "Running", "ready": [True, True]} where "ready" lists whether each container is ready.\n\nWrite `ready_pods(pods)` returning the sorted names of pods that are Running AND have every container ready (and at least one container).',
        starter: 'def ready_pods(pods):\n    pass\n',
        tests: 'pods = [\n    {"name": "mill-2", "phase": "Running", "ready": [True, True]},\n    {"name": "mill-1", "phase": "Running", "ready": [True]},\n    {"name": "mill-3", "phase": "Running", "ready": [True, False]},\n    {"name": "mill-4", "phase": "Pending", "ready": [True]},\n    {"name": "mill-5", "phase": "Running", "ready": []},\n]\nassert ready_pods(pods) == ["mill-1", "mill-2"]\nassert ready_pods([]) == []',
        hint: 'Keep p when p["phase"] == "Running" and p["ready"] and all(p["ready"]). Then sort the names.',
        solution: 'def ready_pods(pods):\n    return sorted(p["name"] for p in pods if p["phase"] == "Running" and p["ready"] and all(p["ready"]))\n' },
    ],
  }],
  bosses: [
    { ...boss('wh-hoot', 'Professor Hoot', 'the Owl Who Thinks Out Loud', 'fw-owl',
      'In the top of the tallest windmill an old owl reads three books at once and finishes your sentences. Mostly correctly. He would like to know whether you can tell when he is guessing.',
      ['wh-llm', 'wh-ai'], [
        hard('h1', 'An assistant invents a function that does not exist in your library. The best habit?', ['Check the official docs or run the code before trusting it', 'Trust it: it sounded sure', 'Ask the same question louder', 'Raise the temperature'], 'Verify, then use.'),
        hard('h2', 'Your support bot should answer only from your help pages. Which approach fits?', ['Retrieve the relevant pages and put them in the prompt (RAG), telling it to say when the answer is not there', 'Hope the model memorised them', 'Fine-tune on random internet text', 'Set temperature to 2'], 'Ground answers in your own sources.'),
        hard('h3', 'An agent proposes deleting a folder to "clean up". You should…', ['Read the command and approve it only if you understand and want it', 'Approve everything to save time', 'Give it admin rights everywhere', 'Ignore it and let it continue'], 'Destructive commands deserve a human look.'),
        order('h4', 'Order a good loop for building a feature with an AI coding agent.', ['Ask it to read the relevant code and explain it', 'Agree on a short plan', 'Implement one small step', 'Run the tests', 'Review the diff yourself', 'Commit, then take the next step'], 'Explore, plan, code, test, review, commit.'),
      ], 140, 18), field: true, x: 30, y: 33 } as Boss,
    boss('wh-boss', 'Captain Nimbus', 'the Heron Who Steers the Clouds', 'fw-heron',
      'On the highest hill, where the windmills whisper, a grey heron in a captain\'s coat steers a fleet of cloud-ships full of crates. Nothing leaves the Heights without her nod, and she only nods at careful hands.',
      ['wh-docker', 'wh-k8s', 'wh-ops', 'wh-llm', 'wh-ai'], [
        hard('h1', 'Every code change makes the Docker build reinstall all dependencies. The likely cause?', ['The Dockerfile copies all the code before running pip install, breaking the layer cache', 'Docker has no cache', 'The base image is too small', 'Dependencies always reinstall'], 'Copy the dependency file first, install, then copy the code.', undefined, S),
        hard('h2', 'A Pod starts, but traffic arrives before the app has loaded and users get errors. What is missing?', ['A readiness probe', 'More CPU', 'A bigger image', 'A ConfigMap'], 'Readiness keeps the Pod out of the Service until it is ready.', undefined, S),
        hard('h3', 'Which file describes a Kubernetes Deployment of 3 replicas?', ['A YAML manifest with kind: Deployment and replicas: 3', 'A Dockerfile with REPLICAS 3', 'A package.json script', 'A .env file'], 'kubectl apply -f deployment.yaml.'),
        hard('h4', 'Users report slowness, but average latency looks fine. What should you check?', ['The p95 or p99 latency, and traces of the slow requests', 'Only the average', 'The colour of the dashboard', 'The number of commits'], 'Averages hide the slow tail.', undefined, S),
        hard('h5', 'Where should your rule "always run the tests before committing" live so the coding agent follows it?', ['In the project\'s instruction file (CLAUDE.md or AGENTS.md)', 'In a sticky note on your monitor', 'In the Dockerfile', 'Nowhere: agents know already'], 'Agents read those files at the start of every session.'),
        hard('h6', 'A deploy broke checkout at 5 pm on Friday. The calmest professional move?', ['Roll back, confirm checkout works, then write down what happened without blame', 'Debug in production all night', 'Blame whoever deployed', 'Do nothing until Monday'], 'Restore first; learn in a blameless review.'),
      ], 200, 22),
  ],
};
