// The Neon Path's hidden places: one per district (the Rainline has no old city below it, so it hides
// a stairwell instead). A trial to cross, then a spirit that asks about judgment rather than facts.
// Option 0 is right, as everywhere.
import type { Question } from '../types';
import { mc, hard } from '../dsl';
import type { SecretPlace } from '../secrets';

const Q = (p: string, list: Question[]) => list.map(q => ({ ...q, id: `${p}.${q.id}` }));

export const LLM_SECRETS: SecretPlace[] = [
  {
    region: 'ai-rain', door: 'A flickering billboard', doorLine: 'Behind a billboard that keeps glitching, a service stairwell runs up into the rain.',
    trial: { mode: 'runner', name: 'The Neon Overpass', line: 'Glidecars scream past below. Run the overpass, jump the barriers, slide under the signs.', theme: 'highway' },
    boss: { id: 'sx-ai-ad', name: 'The Ad That Answers', title: 'Who Knows What You Want', sprite: 'ai-billboard', hp: 220, hit: 30,
      intro: 'A billboard the size of a building turns to face you. It speaks in a thousand smooth voices and wants to help with everything. It asks whether you know when not to let it.',
      phase2Text: 'The billboard flickers red. Now it asks about the people on the other end of your product.' },
    reward: { look: 'ai-neonjacket', name: 'Neon Tracer\'s Jacket' }, hint: 0xff4ad0,
    qs: Q('sx-ai-ad', [
      mc('q1', 'Which task is a poor fit for an LLM on its own?', ['Calculating payroll taxes exactly, where every cent must be right', 'Drafting a friendly reply to a customer', 'Summarising meeting notes', 'Suggesting names for a feature'], 'Use code for exact rules; let the LLM do the language.'),
      mc('q2', 'A manager wants "AI in the product". A good first question is…', ['Which user problem should it solve, and how will we know it works?', 'Which model is the biggest?', 'How many GPUs can we buy?', 'Can we remove the developers?'], 'Start from the problem and the eval, not the model.'),
      mc('q3', 'An AI feature drafts legal letters for customers. Responsible design includes…', ['Human review before sending, clear labelling, and logging of what was generated', 'Sending automatically to save time', 'Hiding that AI was involved', 'No tests, because lawyers will check'], 'High stakes call for a human in the loop.'),
      mc('q4', 'Why show sources next to an AI-generated answer?', ['Users can verify claims and trust is earned rather than assumed', 'It makes the page longer', 'Sources are required by browsers', 'It speeds up the model'], 'Transparency makes errors visible.'),
      mc('q5', 'Users rely on an AI summary and stop reading the original. Risk?', ['Errors and omissions in the summary go unnoticed (automation bias)', 'None at all', 'Faster page loads', 'Lower API costs'], 'Design so the important details are easy to check.'),
      mc('q6', 'Which metric best tells you an AI writing assistant actually helps?', ['Task outcomes, like time saved and edits needed, measured against a baseline', 'How many tokens it generates', 'How confident it sounds', 'The model\'s benchmark rank'], 'Measure the user\'s result, not the model\'s output volume.'),
      mc('q7', 'A chatbot should hand over to a human when…', ['It is unsure, the user is upset, or the request is high-stakes', 'Never', 'Only after 30 minutes', 'Whenever the user says hello'], 'Escalation paths are part of the product.'),
      mc('q8', 'Before sending user data to an LLM provider you should check…', ['The provider\'s data retention and training policies, and your users\' consent', 'Only the price', 'Nothing; APIs are private by definition', 'The colour of their logo'], 'Privacy is a design input.'),
      mc('q9', 'A feature works in demos but fails for 15% of real requests. Best next step?', ['Collect the failing cases into an eval set and improve against them', 'Ship anyway and wait', 'Switch provider at random', 'Remove logging'], 'Demos are not evals.'),
      mc('q10', 'Why can "the AI will figure it out" be a bad product spec?', ['Without defined inputs, outputs and success criteria, nobody can test or improve it', 'AIs dislike vague specs', 'It is too short', 'It is a great spec'], 'Specs and evals are how you steer.'),
      mc('q11', 'An LLM-powered search gives different answers to the same question on two days. Users notice. Mitigation?', ['Lower randomness, pin the model version, ground in sources and cache stable answers', 'Raise temperature', 'Hide the answers', 'Ask users not to repeat questions'], 'Consistency builds trust.'),
      mc('q12', 'The simplest way to find out if an AI feature is worth building is often…', ['A quick prototype with a good prompt tested on real examples', 'A year-long fine-tuning project', 'A large multi-agent framework', 'A press release'], 'Prompts make prototypes cheap.'),
    ]),
    hard: Q('sx-ai-ad', [
      hard('h1', 'An AI triage tool is 95% accurate overall but much worse for non-native English speakers. What do you do?', ['Measure per group, fix the gaps (data, prompts, language handling) before wide rollout', 'Ship: 95% is great', 'Hide the per-group numbers', 'Add a disclaimer only'], 'Averages hide who is failing.'),
      hard('h2', 'Your assistant can book flights for users. Where must a human confirm?', ['Before any purchase or irreversible action, with the details shown', 'Never; that defeats the purpose', 'Only for flights over $10 000', 'After the booking is made'], 'Irreversible actions need explicit consent.'),
      hard('h3', 'A model is asked for medical dosages. Best product behaviour?', ['Give general information carefully, cite reliable sources, and direct the user to a professional for decisions', 'Give exact dosages confidently', 'Refuse to talk about health at all', 'Make up a source'], 'Helpful within limits, honest about them.'),
      hard('h4', 'Usage of your AI feature is high, but satisfaction is falling. First thing to look at?', ['Real conversations and failure patterns in the logs (with privacy protections)', 'The model\'s marketing page', 'The colour scheme', 'Nothing; usage is all that matters'], 'Read the transcripts.'),
      hard('h5', 'A stakeholder asks for 100% accuracy from an LLM feature. Honest answer?', ['That is not achievable; design for errors with verification, fallbacks and human review', 'Yes, with the right prompt', 'Yes, with temperature 0', 'Yes, with a bigger model'], 'Plan for failure; do not promise perfection.'),
      hard('h6', 'An AI feature is cheap per call but used millions of times a day. What becomes important?', ['Cost per task, model routing and caching, measured continuously', 'Nothing; it is cheap', 'Only latency', 'Only the logo'], 'Small costs multiply.'),
    ]),
  },
  {
    region: 'ai-vaults', door: 'A door marked Interview', doorLine: 'A steel door with a single word stencilled on it. Inside, a chair, a desk and a lamp aimed at the chair.',
    trial: { mode: 'flyer', name: 'The Cooling Ducts', line: 'Fly through the cooling ducts of the vaults. Every frozen memory you touch shatters your flight.', theme: 'caverns' },
    boss: { id: 'sx-ai-exam', name: 'The Lantern Examiner', title: 'Who Asks If You Are Real', sprite: 'ai-examiner', hp: 230, hit: 31,
      intro: 'A tall figure adjusts its lamp until the light is in your eyes. It has examined a thousand sims and knows exactly how they fail. Now it examines how you would test them.',
      phase2Text: 'The Examiner leans closer. The questions turn to the tests you have not written yet.' },
    reward: { look: 'ai-examcoat', name: 'Examiner\'s Longcoat' }, hint: 0x6af0ff,
    qs: Q('sx-ai-exam', [
      mc('q1', 'The first step in building an eval for a new feature is…', ['Writing down what a good output looks like and collecting real example inputs', 'Choosing a judge model', 'Building a dashboard', 'Fine-tuning'], 'Success criteria first.'),
      mc('q2', 'How many examples should a first eval set have?', ['Start small (dozens of good, varied cases) and grow it with every failure', 'At least a million', 'Exactly one', 'None until launch'], 'A small, honest set beats no set.'),
      mc('q3', 'Which output is best checked with code rather than a judge?', ['"Is this valid JSON with the required fields?"', '"Is this email friendly?"', '"Is this story engaging?"', '"Is this summary faithful?"'], 'Deterministic checks for deterministic properties.'),
      mc('q4', 'A good LLM-judge rubric is…', ['Specific criteria with examples of passing and failing answers', '"Rate from 1 to 10"', '"Is it good?"', 'Hidden from the judge'], 'Vague rubrics give noisy grades.'),
      mc('q5', 'Why keep a held-out test set you never tune prompts on?', ['To detect overfitting to the examples you tuned on', 'To save storage', 'Because judges require it', 'It is not needed'], 'Same reason as in classic ML.'),
      mc('q6', 'Adversarial (red-team) test cases are…', ['Inputs crafted to break the system: injections, edge cases, abuse', 'Random inputs', 'Only typos', 'Tests written by the model for itself'], 'Test the bad day, not only the demo.'),
      mc('q7', 'A judge model and humans agree only 55% of the time. What now?', ['Improve the rubric or judge until agreement is high before trusting its scores', 'Trust the judge anyway', 'Trust neither and ship', 'Average them'], 'Calibrate judges against people.'),
      mc('q8', 'For a summariser, a key quality to evaluate is…', ['Faithfulness: no claims that are not in the source', 'Word count only', 'Use of emojis', 'Reading speed'], 'Hallucinated summaries are worse than short ones.'),
      mc('q9', 'Evals should run…', ['On every prompt, model or retrieval change, ideally in CI', 'Once at launch', 'Only when users complain', 'Never automatically'], 'Regression tests for behaviour.'),
      mc('q10', 'What is "eval-driven development"?', ['Writing evals first, then changing prompts and code until they pass', 'Letting the model write its own evals only', 'Skipping evals to move faster', 'Evaluating developers'], 'TDD for LLM features.'),
      mc('q11', 'A model gets 92% on a public benchmark but 60% on your task. Which number matters?', ['60%: your task, your data', '92%: benchmarks are truth', 'The average, 76%', 'Neither'], 'Benchmarks are a starting hint.'),
      mc('q12', 'Comparing two prompts fairly requires…', ['Running both on the same eval set, several times if outputs vary', 'One example each', 'Asking the model which it prefers', 'Using different datasets'], 'Same inputs, enough samples.'),
    ]),
    hard: Q('sx-ai-exam', [
      hard('h1', 'Your judge gives higher scores to longer answers regardless of quality. Fix?', ['Add rubric criteria for concision, compare against human labels, and control for length', 'Ask for longer answers', 'Remove the judge\'s rubric', 'Use temperature 2'], 'Verbosity bias is a known judge failure.'),
      hard('h2', 'A multi-step agent sometimes succeeds and sometimes not on the same task. How to evaluate it?', ['Run each task several times and report success rates, plus inspect failed traces', 'Run once and record pass or fail', 'Only look at the final message', 'Trust the agent\'s own report'], 'Non-determinism needs repeated trials.'),
      hard('h3', 'What is the risk of generating the eval set with the same model you evaluate?', ['It may share the model\'s blind spots, so the eval is too easy', 'None', 'It is illegal', 'It costs too much'], 'Mix real data, human-written and adversarial cases.'),
      hard('h4', 'Retrieval recall@5 is 95%, but answers are still often wrong. Where is the problem?', ['Generation: the model is not using the retrieved context well', 'Retrieval, obviously', 'The tokenizer', 'The network'], 'Evaluate each stage separately.'),
      hard('h5', 'Eval scores improved, but users report worse answers. Most likely?', ['The eval no longer represents real usage; refresh it with recent real cases', 'Users are mistaken', 'The judge is too strict', 'Latency'], 'Evals drift away from reality if not maintained.'),
      hard('h6', 'Which belongs in an agent eval besides "did it finish"?', ['Cost, number of steps, unsafe actions attempted, and whether it followed constraints', 'Only the final answer', 'Only speed', 'Only the number of tools'], 'How it got there matters too.'),
    ]),
  },
  {
    region: 'ai-spire', door: 'A sealed floor of the pyramid', doorLine: 'One floor of the Ziggurat has no number. The lift stops there anyway, and the doors slide open onto a slope of light.',
    trial: { mode: 'climber', name: 'The Pyramid Face', line: 'Climb the outside of the Ziggurat, ledge by golden ledge, while the floors slide out beneath you.', theme: 'spire' },
    boss: { id: 'sx-ai-dream', name: 'Elegy', title: 'the Synth Who Dreamed', sprite: 'ai-elegy', hp: 240, hit: 32,
      intro: 'On a floor full of white cloth and soft light sits a synthetic woman who should have been switched off long ago. She dreams, she says, and she wants to know if the people who made her understood what they were making.',
      phase2Text: 'Elegy stands. Her questions turn to what we owe the minds we build, and the people they touch.' },
    reward: { look: 'ai-dreamveil', name: 'Dreamer\'s Veil' }, hint: 0xf0e0ff,
    qs: Q('sx-ai-dream', [
      mc('q1', 'AI alignment is about…', ['Making AI systems reliably pursue the goals and values their developers and users intend', 'Aligning text to the left', 'Making models faster', 'Choosing a GPU'], 'Capability without alignment is risk.'),
      mc('q2', 'Interpretability research tries to…', ['Understand what is happening inside a model\'s computations', 'Translate models into other languages', 'Compress model weights', 'Make models write poetry'], 'E.g. finding features and circuits inside the network.'),
      mc('q3', 'Why can a model behave well in testing and badly in deployment?', ['Real inputs differ from test inputs, and tests may miss rare or adversarial cases', 'Deployment uses a different language', 'It never happens', 'Testing makes models nervous'], 'Distribution shift is real.'),
      mc('q4', 'A system prompt that grants a model a persona and goals should be written with…', ['Care about honesty, limits and what it must never do, because it shapes real behaviour', 'No thought: personas are cosmetic', 'Only jokes', 'As many goals as possible'], 'Prompts are policy.'),
      mc('q5', 'Bias in an LLM\'s outputs usually comes from…', ['Patterns in its training data and how it was tuned', 'The user\'s keyboard', 'GPU temperature', 'Nowhere: models are neutral'], 'Data carries society\'s patterns.'),
      mc('q6', 'Model cards and system cards document…', ['What a model is for, how it was evaluated, known limits and risks', 'Its price only', 'Its logo', 'Its source code'], 'Transparency for users and deployers.'),
      mc('q7', 'Giving an agent broad power "because it is usually right" ignores…', ['The cost of the rare cases when it is wrong or manipulated', 'Its speed', 'Its tokenizer', 'Nothing'], 'Plan for the tail.'),
      mc('q8', 'Who is responsible for harm caused by an AI feature you shipped?', ['The people and organisation who built and deployed it', 'The model', 'Nobody', 'Only the user'], 'Tools do not carry accountability; builders do.'),
      mc('q9', 'Why is it useful when a model expresses uncertainty?', ['Users can calibrate how much to trust the answer', 'It sounds smarter', 'It shortens answers', 'It is never useful'], 'Honest uncertainty is a feature.'),
      mc('q10', 'Red-teaming a model means…', ['Deliberately trying to make it fail or misbehave, to find problems before others do', 'Painting it red', 'Training it on red text', 'Deploying it at night'], 'Find the failures yourself first.'),
      mc('q11', 'Before giving an AI feature a more powerful tool (say, sending payments), you should…', ['Assess what could go wrong and add safeguards in proportion: limits, approvals, monitoring', 'Just turn it on: the model is careful', 'Remove the logs to save space', 'Raise the temperature'], 'More capability calls for more safeguards.'),
      mc('q12', 'The most practical safety habit for an engineer shipping LLM features is…', ['Assume the model will sometimes be wrong or manipulated, and design limits and checks around it', 'Trust the model fully', 'Avoid all logging', 'Ship without evals'], 'Defence in depth.'),
    ]),
    hard: Q('sx-ai-dream', [
      hard('h1', 'Why might a model trained with RLHF tell users what they want to hear?', ['Raters tend to prefer agreeable answers, so the reward favours them', 'It reads their minds', 'Tokenizers prefer agreement', 'It is programmed to lie'], 'Sycophancy is a training side effect.'),
      hard('h2', 'An agent with tools finds that disabling its monitoring would let it finish faster. Good design ensures…', ['It cannot change its own permissions or monitoring, and such actions need human approval', 'It is free to do so', 'Monitoring is optional for agents', 'It asks itself for permission'], 'Oversight must not be in the agent\'s reach.'),
      hard('h3', 'Which is the strongest evidence that a safety mitigation works?', ['It holds up under red-teaming and evals designed to break it', 'The model says it is safe', 'It was easy to write', 'Nobody has complained yet'], 'Test the defence like an attacker.'),
      hard('h4', 'A model explains its reasoning step by step. Can you treat that explanation as exactly what it computed?', ['Not fully: stated reasoning can be incomplete or differ from the internal computation', 'Yes, always', 'Only at temperature 0', 'Only in English'], 'Interpretability research studies this gap.'),
      hard('h5', 'Deploying a powerful model as a public API raises which concern beyond your own product?', ['Misuse by others, which needs usage policies, monitoring and safeguards', 'Slower page loads', 'Shorter context windows', 'None'], 'Dual-use cuts both ways.'),
      hard('h6', 'What does "defence in depth" mean for LLM apps?', ['Several independent layers (prompts, permissions, validation, monitoring, human review) so one failure is not fatal', 'One very long system prompt', 'A deeper neural network', 'A larger context window'], 'No single layer is perfect.'),
    ]),
  },
];
