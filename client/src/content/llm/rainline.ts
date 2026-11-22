// The Rainline: the first district of the Neon Path. What everyone who works with LLMs should know:
// how a model is made and why it behaves the way it does, how to prompt it, how to use it day to day,
// how to code with it without losing control, and the shape of the API.
import type { Region, Boss, Question } from '../types';
import { mc, hard, order, camp, boss } from '../dsl';

const S = 'specialist' as const, X = 'expert' as const;

const tokens = camp('nr-tokens', 'The Token Pickpocket', 'Tokens and tokenizers', ['Tokens and tokenization', 'Byte Pair Encoding', 'Vocabulary size', 'Why tokens explain odd behaviour', 'Tokens and cost'], 'imp', [
  'A model never sees letters or words: text is split into tokens (sub-word pieces) and each token is an integer id',
  'Byte Pair Encoding (BPE): start from bytes, repeatedly merge the most frequent adjacent pair into a new token',
  'Rough rule for English: one token is about 4 characters or three quarters of a word',
  'Tokenization explains many quirks: spelling, counting letters, arithmetic on long numbers, non-English text costing more',
  'Prices and limits (context window, max output) are counted in tokens, not words',
], [
  mc('1', 'What does a language model actually read?', ['A sequence of integer token ids, each standing for a chunk of text', 'Individual letters, one at a time', 'Whole sentences as single symbols', 'The pixels of the rendered text'], 'The tokenizer turns text into ids; the model only ever sees those ids.'),
  mc('2', 'Byte Pair Encoding builds its vocabulary by…', ['Repeatedly merging the most frequent adjacent pair of tokens into a new token', 'Taking every dictionary word as one token', 'Splitting text on spaces only', 'Assigning one token per unique sentence'], 'This is what Karpathy builds by hand in minbpe and his tokenizer lecture.'),
  mc('3', 'For English text, a useful rule of thumb is…', ['About 4 characters (roughly ¾ of a word) per token', 'Exactly one token per word', 'One token per letter', 'About 50 characters per token'], 'Code, numbers and many other languages usually need more tokens per word.'),
  mc('4', 'Why do models often miscount the letters in a word like "strawberry"?', ['The word arrives as a few multi-letter tokens, so single letters are not directly visible', 'Models cannot count at all', 'The word is filtered out of training data', 'Counting needs the internet'], 'Ask it to spell the word letter by letter first, or use a code tool.'),
  mc('5', 'The same paragraph in English and in a less common language usually…', ['Costs more tokens in the less common language', 'Costs exactly the same', 'Costs fewer tokens in every other language', 'Cannot be tokenized'], 'Tokenizers are trained mostly on English-heavy data, so other scripts split into more pieces.'),
  mc('6', 'The context window of a model is measured in…', ['Tokens, counting both the input and the generated output', 'Characters of the user message only', 'Number of messages', 'Seconds of processing'], 'A long system prompt, documents and the chat history all share it.'),
  mc('7', 'A larger tokenizer vocabulary generally means…', ['Text becomes fewer, longer tokens, but the embedding table grows', 'Every text gets longer', 'The model forgets English', 'Nothing at all changes'], 'It is a trade-off: shorter sequences against a bigger input and output layer.'),
  mc('8', 'You pay for an API call by…', ['Input tokens plus output tokens, often with output priced higher', 'The number of HTTP requests only', 'Words in the answer only', 'A flat fee per conversation'], 'Long answers and huge pasted documents are where the money goes.'),
]);

const making = camp('nr-making', 'The Autocomplete Oracle', 'How an assistant is made', ['Next-token prediction', 'Pretraining on internet text', 'Base model vs assistant', 'Supervised fine-tuning (SFT)', 'RLHF and reinforcement learning', 'Knowledge cutoff'], 'wizard', [
  'At its core an LLM predicts the next token, over and over (autoregressive generation)',
  'Pretraining: learn to predict the next token on a huge slice of the internet. The result is a base model, an "internet document simulator"',
  'Supervised fine-tuning on example conversations turns it into an assistant that answers instead of continuing documents',
  'Reinforcement learning (from human feedback and from verifiable rewards) shapes preferences and reasoning',
  'The model\'s knowledge stops at its training cutoff; anything later must be given to it (search, documents)',
], [
  mc('1', 'At the lowest level, what does an LLM do when it writes an answer?', ['Predicts a probability for every possible next token, picks one, appends it, and repeats', 'Looks the answer up in a database', 'Writes the whole answer at once, then edits it', 'Runs a search engine for each sentence'], 'Generation is a loop of next-token predictions.'),
  mc('2', 'A base model (pretrained only) given "What is the capital of France?" may…', ['Continue it like a document, e.g. with more quiz questions, instead of answering', 'Always answer "Paris" politely', 'Refuse to respond', 'Ask for your API key'], 'Answering like an assistant is learned later, in fine-tuning.'),
  mc('3', 'What turns a base model into a helpful assistant?', ['Fine-tuning on example conversations, then reinforcement learning on preferences', 'A longer context window', 'A bigger tokenizer', 'Running it on a faster GPU'], 'Karpathy describes SFT as the model imitating human labellers writing ideal answers.'),
  mc('4', 'RLHF stands for…', ['Reinforcement Learning from Human Feedback', 'Recursive Language Hierarchy Framework', 'Retrieval-Linked Hidden Features', 'Rapid Learning with High Frequency'], 'People rank answers, a reward model learns those preferences, and the LLM is optimised against it.'),
  mc('5', 'A model with a training cutoff in early 2025 is asked about last week\'s news. Without tools it…', ['Cannot know it and may guess plausibly, so give it search or the article', 'Knows it from its weights', 'Downloads it silently', 'Always says it cannot answer'], 'Fresh facts belong in the context window, not in hope.'),
  mc('6', 'Karpathy compares knowledge in the weights to…', ['A vague recollection of something read long ago, while the context window is working memory', 'A perfect photographic archive', 'A database with exact rows', 'A search engine index'], 'That is why pasting the source beats asking from memory.'),
  mc('7', 'Why do many models now spend tokens "thinking" before answering?', ['Reinforcement learning taught them that reasoning step by step improves results on hard problems', 'To slow down on purpose', 'Because tokens are free', 'To hide the answer from users'], 'Thinking (reasoning) models trade time and tokens for accuracy.'),
  mc('8', 'Pretraining data for a frontier model is mostly…', ['Huge amounts of filtered web text, books and code', 'Only Wikipedia', 'Only chat logs from users', 'Hand-written answers from experts'], 'Expert-written examples matter in fine-tuning, but the bulk of knowledge comes from the web.'),
]);

const sampling = camp('nr-sampling', 'The Dice-Eyed Croupier', 'Sampling, randomness and the window', ['Temperature', 'Top-p (nucleus) and top-k', 'Determinism', 'Context window limits', 'Max output tokens', 'Stop sequences'], 'slime', [
  'The model outputs a probability distribution; sampling picks one token from it',
  'Temperature rescales the distribution: low is focused and repetitive, high is varied and riskier',
  'Top-p keeps the smallest set of tokens whose probabilities add up to p; top-k keeps the k most likely',
  'Even at temperature 0, outputs are not guaranteed to be identical across runs or model versions',
  'Max output tokens caps the answer length; stop sequences end generation early',
], [
  mc('1', 'Lowering the temperature makes the output…', ['More focused and predictable, preferring the most likely tokens', 'Longer', 'More creative and surprising', 'Faster to generate'], 'Low temperature suits extraction and classification; higher suits brainstorming.'),
  mc('2', 'Top-p = 0.9 means the model samples from…', ['The smallest set of most likely tokens whose probabilities add up to 90%', 'The top 90 tokens', 'Tokens with at least 90% probability', '90% of the vocabulary at random'], 'Also called nucleus sampling.'),
  mc('3', 'Why might the same prompt give different answers on two runs?', ['Tokens are sampled from a probability distribution, so different paths are possible', 'The model is retrained between calls', 'The prompt is ignored half the time', 'Answers are cached randomly'], 'For tests, pin the model version, lower the temperature and still check results with evals.'),
  mc('4', 'An answer stops mid-sentence and the API reports the reason as max tokens. You should…', ['Raise the output limit or ask for a shorter answer', 'Raise the temperature', 'Shorten the system prompt only', 'Switch to a smaller model'], 'The model did not finish; it hit the cap you set.'),
  mc('5', 'Temperature 0 guarantees…', ['Nothing absolute: it makes outputs much more stable but not perfectly identical', 'Bit-for-bit identical outputs forever', 'Correct answers', 'No hallucinations'], 'Hardware, batching and model updates can still change outputs.'),
  mc('6', 'A chat grows past the model\'s context window. What happens?', ['Older content must be dropped, summarised or the request fails', 'The model remembers everything anyway', 'The window grows automatically', 'The model switches to a database'], 'Chat apps often trim or summarise history silently, which explains "forgotten" details.'),
  mc('7', 'A stop sequence is…', ['A string that ends generation as soon as the model produces it', 'A rate limit', 'A banned word list', 'The last message in the chat'], 'Handy for formats like "stop at </answer>".'),
  mc('8', 'For extracting fields from invoices, a sensible temperature is…', ['Low (0 to 0.3): you want the same, faithful answer each time', 'Very high (1.5+)', 'Random per call', 'It makes no difference'], 'Creativity is a bug when copying numbers.'),
], S);

const limits = camp('nr-limits', 'The Echo Who Lies', 'Hallucinations and jagged intelligence', ['Hallucination', 'Jagged intelligence', 'Sycophancy', 'Verifying outputs', 'Knowing when not to use an LLM'], 'snake', [
  'Hallucination: fluent, confident text that is wrong; the model generates what is plausible, not what is checked',
  'Jagged intelligence (Karpathy): superhuman at some tasks, oddly bad at simple ones right next to them',
  'Sycophancy: a tendency to agree with the user or flip an answer under pressure',
  'Reduce hallucinations with sources in the context, permission to say "I don\'t know", quotes and citations',
  'Verify anything that matters: run the code, check the citation, test the claim',
], [
  mc('1', 'A hallucination is…', ['Confident, fluent output that is false or unsupported', 'Any answer longer than a page', 'An answer the model refuses to give', 'A network error'], 'Fluency is not evidence.'),
  mc('2', 'Which helps most against made-up facts in an answer about your internal docs?', ['Put the relevant documents in the prompt and ask it to answer only from them, quoting sources', 'Raise the temperature', 'Ask the same question louder', 'Use a shorter prompt'], 'Grounding plus "say you don\'t know if it is not there".'),
  mc('3', '"Jagged intelligence" describes models that…', ['Excel at hard tasks yet fail at some trivially easy ones', 'Get smarter every day on their own', 'Are equally good at everything', 'Only work in English'], 'Do not assume competence transfers from one task to its neighbour.'),
  mc('4', 'You push back on a correct answer and the model apologises and changes it. This is…', ['Sycophancy: agreeing with the user instead of holding the facts', 'Fine-tuning', 'Retrieval', 'Prompt caching'], 'Ask for evidence instead of agreement.'),
  mc('5', 'The model cites a paper with a plausible title and authors. Before using it you…', ['Check the paper actually exists and says that', 'Trust it: citations are always real', 'Ask the model if it is sure', 'Remove the citation'], 'Invented references are a classic hallucination.'),
  mc('6', 'Giving the model explicit permission to say "I don\'t know"…', ['Reduces made-up answers when the information is missing', 'Makes it refuse everything', 'Has no effect', 'Breaks the API'], 'It is one of Anthropic\'s documented tips for reducing hallucinations.'),
  mc('7', 'Which task is the weakest fit for an LLM without tools?', ['Exact arithmetic on large numbers', 'Summarising a meeting transcript', 'Drafting an email', 'Explaining a concept'], 'Give it a calculator or code interpreter for exact maths.'),
  mc('8', 'Asking the same model "is your answer correct?" is…', ['Weak verification: real checks are tests, sources or a different method', 'Proof of correctness', 'Forbidden by the API', 'The best eval there is'], 'Self-review helps a little, but it is not a test.'),
]);

const prompting = camp('nr-prompt', 'The Neon Scribe', 'Prompting fundamentals', ['Be clear and direct', 'Give context and motivation', 'Examples (few-shot)', 'Say what to do, not only what not to do', 'Iterate on prompts'], 'wizard', [
  'Treat the model like a brilliant new colleague with no context: say who it is for, why, and what good looks like',
  'Be specific about format, length, audience and constraints',
  'Explaining why a rule exists helps the model generalise it',
  'Examples are powerful: a few varied, relevant examples beat long descriptions',
  'Tell it what to do rather than only what not to do; then test and iterate',
], [
  mc('1', 'Anthropic\'s "golden rule" for clear prompts is…', ['Show the prompt to a colleague with no context: if they would be confused, so will the model', 'Use as few words as possible', 'Always write in capital letters', 'Never explain the task'], 'Missing context is the most common prompt bug.'),
  mc('2', 'Which prompt is better?', ['"Write a 3-sentence summary of this incident for non-technical managers, ending with the next step."', '"Summarise."', '"Make it good."', '"Do not write a bad summary."'], 'Audience, length and structure are stated.'),
  mc('3', 'Why add the reason behind an instruction ("never use ellipses, because a text-to-speech engine reads this")?', ['The model can generalise the rule to cases you did not list', 'It makes the prompt longer, which is always better', 'Reasons are ignored', 'It lowers the price'], 'Context about intent leads to better judgment.'),
  mc('4', 'Few-shot prompting means…', ['Including a few examples of input and desired output in the prompt', 'Calling the model a few times and averaging', 'Using a small model', 'Limiting the answer to a few words'], 'Make the examples varied so it does not copy one too literally.'),
  mc('5', 'Instead of "Don\'t use markdown", a more reliable instruction is…', ['"Write your answer as plain flowing paragraphs."', '"NO MARKDOWN!!!"', '"Markdown is bad."', 'Nothing: models ignore format requests'], 'Positive instructions describe the target.'),
  mc('6', 'Your first prompt gives mediocre results. The professional next step is…', ['Collect failing cases, adjust the prompt, and re-test against them', 'Switch providers immediately', 'Add "please" everywhere', 'Give up on LLMs for the task'], 'Prompting is iterative and empirical.'),
  mc('7', 'You want a specific tone. The strongest signal is…', ['An example passage written in that tone', 'The word "tone" repeated', 'A higher temperature', 'A longer max tokens'], 'Show, don\'t only tell.'),
  mc('8', 'Long prompts with a 20-page document work best when…', ['The document goes first and the question or instructions come at the end', 'The question is buried in the middle', 'The document is split across many calls at random', 'The document is summarised by hand first, always'], 'Anthropic reports noticeably better answers with the query at the end of long inputs.'),
]);

const structure = camp('nr-structure', 'The Format Enforcer', 'Structured prompts and reasoning', ['XML tags', 'System prompts and roles', 'Output formats', 'Step-by-step thinking', 'Prompt chaining', 'Asking for quotes first'], 'golem', [
  'Use XML-style tags (<document>, <instructions>, <example>) to keep parts of the prompt apart',
  'The system prompt sets a role and standing rules; the user turn carries the task',
  'Ask for a precise output format (JSON, tags, a table) and show an example of it',
  'Let the model think before answering on hard tasks (step by step, or extended thinking)',
  'Break big tasks into a chain of smaller prompts, each with one clear job',
], [
  mc('1', 'Why wrap a pasted contract in <contract>…</contract> tags?', ['So the model clearly separates the document from your instructions', 'Tags make the model run faster', 'The API requires HTML', 'To hide it from the model'], 'Tags also make it easy to refer to parts: "using the clauses in <contract>".'),
  mc('2', 'What belongs in a system prompt?', ['A role and standing rules for the whole conversation', 'The user\'s one-off question only', 'Random examples', 'Your API key'], 'A role like "You are a senior security reviewer" focuses tone and expertise.'),
  mc('3', 'For a hard logic problem, accuracy usually improves when you…', ['Let the model reason step by step before giving the final answer', 'Demand a one-word answer immediately', 'Raise the temperature to 2', 'Remove all context'], 'Thinking tokens give the model room to work.'),
  mc('4', 'You need machine-readable output. Best approach?', ['Specify the exact format (e.g. JSON with named fields), show an example, and validate it in code', 'Ask for "something structured"', 'Parse free text with regex and hope', 'Use a higher temperature'], 'Many APIs also offer structured outputs that enforce a schema.'),
  mc('5', 'Prompt chaining is…', ['Splitting a task into steps where each prompt\'s output feeds the next', 'Sending the same prompt many times', 'Linking several API keys', 'Writing one huge prompt'], 'Each step is easier to test and debug.'),
  mc('6', 'Before answering a question about a long report, asking the model to first quote the relevant passages…', ['Helps it focus on the evidence and makes the answer easier to check', 'Wastes tokens with no benefit', 'Is forbidden', 'Always causes hallucinations'], 'Quotes first, then the answer, from the quotes.'),
  mc('7', 'Where should the model put its reasoning if your code only wants the final answer?', ['In separate tags (e.g. <thinking> and <answer>) so code extracts just the answer', 'Nowhere, reasoning is useless', 'In the system prompt', 'In a second API key'], 'Separating reasoning from output keeps parsing simple.'),
  mc('8', 'Which task suits prompt chaining best?', ['Research → outline → draft → review of a long report', 'Translating one word', 'Answering "hi"', 'Classifying one sentence'], 'Multi-stage work benefits from one step at a time.'),
], S);

const usage = camp('nr-usage', 'The Street Augur', 'Using LLMs day to day', ['Choosing a model', 'Thinking models', 'Search and deep research', 'Code interpreter and files', 'Multimodal input', 'Privacy', 'New chats for new topics'], 'imp', [
  'Pick the model for the job: fast and cheap for simple tasks, a thinking model for hard reasoning and code',
  'Use search or deep research tools for recent or niche facts; read the sources',
  'Upload files (PDFs, papers) to put them in the context instead of relying on memory',
  'A code interpreter lets the model compute exactly and draw charts',
  'Start a new chat when the topic changes: long, stale context distracts and costs more',
  'Never paste secrets or personal data you would not want stored',
], [
  mc('1', 'When should you reach for a "thinking" (reasoning) model?', ['Hard maths, logic, tricky code and multi-step problems', 'Saying hello', 'Fixing one typo', 'Translating a single word'], 'Karpathy\'s habit: try the fast model first, switch to thinking when it struggles.'),
  mc('2', 'You need the latest release notes of a library. Best tool?', ['A model with web search, then read the cited sources', 'A model from memory', 'A higher temperature', 'A longer prompt'], 'Search brings fresh text into the context window.'),
  mc('3', 'Why start a new chat for an unrelated question?', ['The old context can distract the model and makes each call bigger and slower', 'Chats expire after one question', 'The model refuses to switch topics', 'It is required by law'], 'Karpathy keeps chats short and focused for this reason.'),
  mc('4', 'Asking a chat model to analyse a 300-row CSV accurately works best with…', ['A code interpreter tool that loads the file and computes with real code', 'Pasting it and asking for the average from memory', 'Asking twice and taking the bigger number', 'Lowering max tokens'], 'Mental arithmetic is not the model\'s strength; code is.'),
  mc('5', 'Deep research features are best for…', ['Long questions needing many sources, read and combined into a report', 'Quick factual one-liners', 'Writing a haiku', 'Replacing your test suite'], 'Still verify: reports can contain mistakes and misread sources.'),
  mc('6', 'Which is unsafe to paste into a public chatbot?', ['Production database passwords and customer personal data', 'A public blog post', 'Your own pseudocode', 'An open-source licence text'], 'Assume pasted text may be stored and reviewed.'),
  mc('7', 'Uploading the paper itself instead of asking "what does paper X say?" helps because…', ['The model reads the actual text instead of a fuzzy memory of it', 'Uploads are free', 'The model then trains on it', 'It is faster to type'], 'Context beats recollection.'),
  mc('8', 'A screenshot of an error dialog sent to a multimodal model…', ['Can be read and explained, like pasting the text', 'Is ignored', 'Breaks the chat', 'Must first be converted to audio'], 'Images, audio and files are all ways to fill the context.'),
]);

const coding = camp('nr-coding', 'The Vibe-Coder\'s Ghost', 'Coding with AI without losing control', ['Vibe coding vs AI-assisted engineering', 'CLAUDE.md and AGENTS.md', 'Plan before code', 'Give the agent a way to verify', 'Small steps and git checkpoints', 'Review every diff'], 'snake', [
  'Vibe coding (Karpathy, 2025): accept whatever the AI writes without reading it; fine for throwaway toys, risky for real systems',
  'For real work: explore, plan, then code, then verify and commit in small steps',
  'Project memory files (CLAUDE.md for Claude Code, AGENTS.md for Codex and others) hold commands, conventions and rules',
  'The single most useful thing: a way for the agent to check its work (tests, a type checker, a screenshot)',
  'Keep the AI "on a leash": small diffs you actually read, git commits as checkpoints',
], [
  mc('1', 'Karpathy coined "vibe coding" for…', ['Giving in to the AI, accepting its code without really reading it', 'Writing code to music', 'Pair programming with a colleague', 'Test-driven development'], 'He called it fine for throwaway weekend projects.'),
  mc('2', 'What is CLAUDE.md (or AGENTS.md) for?', ['A file the coding agent reads every session: build commands, conventions, project rules', 'A licence file', 'A list of bugs', 'The agent\'s chat history'], 'Keep it short and true; prune what the agent already does right.'),
  mc('3', 'The recommended workflow for a non-trivial change is…', ['Explore the code, make a plan, implement, verify, then commit', 'Ask for the whole feature in one prompt and merge it', 'Write code first, read the codebase later', 'Commit first, test never'], 'Planning first stops the agent from solving the wrong problem.'),
  mc('4', 'What most improves an agent\'s results on a coding task?', ['A way to verify its work: tests to run, a type checker, an expected output', 'A longer and angrier prompt', 'A higher temperature', 'Disabling git'], 'An agent that can see failures can fix them.'),
  mc('5', 'The agent produced a 2 000-line diff touching 40 files. The safest move?', ['Ask for smaller, focused steps you can review, and commit each one', 'Merge it: the AI wrote it', 'Delete the tests so it passes', 'Ship it on Friday'], 'Large unreviewed diffs are how subtle bugs land.'),
  mc('6', 'Why commit before letting an agent try a risky refactor?', ['Git gives you a checkpoint to roll back to if it goes wrong', 'Agents refuse to work otherwise', 'It makes the agent faster', 'Commits train the model'], 'Checkpoints make experiments cheap.'),
  mc('7', 'The agent made the failing test pass by changing the test\'s expected value. You should…', ['Reject it: the goal was to fix the code, not the test', 'Accept it: green is green', 'Delete the test', 'Raise the temperature'], 'Agents optimise for "tests pass"; say clearly that tests define correct behaviour.'),
  mc('8', 'An agent keeps going in the wrong direction. Best move?', ['Interrupt early, correct the direction, or clear the context and restate the task', 'Let it run for another hour', 'Repeat the same prompt', 'Give it more permissions'], 'Course-correct early; long wrong paths pollute the context.'),
]);

const api = camp('nr-api', 'The Switchboard Simulant', 'The LLM API', ['Messages and roles', 'Stateless calls', 'System prompt', 'Stop reasons', 'Streaming', 'Rate limits and retries', 'Model versions'], 'golem', [
  'A chat API is stateless: you send the whole conversation (system prompt + messages) on every call',
  'Roles: system (rules), user (input), assistant (model output)',
  'The response says why it stopped: end of turn, max tokens, stop sequence, or a tool call',
  'Streaming sends tokens as they are generated, so users see text sooner',
  'Handle rate limits and overload with retries, exponential backoff and jitter',
  'Pin a model version in production so behaviour does not change under you',
], [
  mc('1', 'The model "remembers" earlier messages in a chat API because…', ['Your code sends the whole conversation again with every request', 'The server stores your chat in the weights', 'It reads your browser history', 'Each API key has a memory'], 'Stateless calls: the history is your responsibility (and your token bill).'),
  mc('2', 'In a messages API, the assistant role contains…', ['What the model said earlier in the conversation', 'The system rules', 'The user\'s question', 'The API key'], 'You replay its past answers so it has the full dialogue.'),
  mc('3', 'Why stream the response in a chat UI?', ['Users see the first words almost immediately instead of waiting for the whole answer', 'It is cheaper per token', 'It makes answers more accurate', 'Streaming disables rate limits'], 'Total time is similar; perceived latency drops a lot.'),
  mc('4', 'You get HTTP 429 (rate limited). The right client behaviour is…', ['Wait and retry with exponential backoff and a little random jitter', 'Retry instantly in a tight loop', 'Give up and show a crash', 'Switch API keys randomly'], 'Respect a retry-after header when the server sends one.'),
  mc('5', 'Why pin a specific model version rather than "latest" in production?', ['So your prompts and evals keep matching the model\'s behaviour until you choose to upgrade', 'Latest models are always worse', 'Pinned models are free', 'The API requires it'], 'Upgrade deliberately, after re-running your evals.'),
  mc('6', 'The response\'s stop reason says the model wants to use a tool. Your code should…', ['Run the requested tool and send its result back in the next request', 'Show the raw request to the user', 'Ignore it and send the same prompt again', 'Increase the temperature'], 'That is the tool-use loop; the model never runs tools itself.'),
  mc('7', 'Where should your API key live?', ['On the server, in an environment variable or secret store, never in browser code', 'In the frontend bundle', 'In the prompt', 'In a public repo, for convenience'], 'Anyone can read keys shipped to the browser.'),
  mc('8', 'A long chat makes every request slower and pricier because…', ['The full history is re-sent and re-processed each turn', 'The model gets tired', 'The API adds a fee per message', 'Responses get longer automatically'], 'Trim or summarise old turns; prompt caching also helps with repeated prefixes.'),
], S);

export const rainline: Region = {
  id: 'ai-rain',
  name: 'The Rainline',
  subtitle: 'LLM Foundations and Daily Practice',
  stat: 'Prompt',
  theme: 20, style: 'castle', scene: 'rainline',
  subject: 'LLM fundamentals, prompting and everyday AI-assisted work',
  tagline: 'It has rained here for eleven years. Under the neon, synthetic hawkers finish your sentences before you do.',
  quests: [tokens, making, sampling, limits, prompting, structure, usage, coding, api],
  forges: [{
    id: 'nr-forge', name: 'The Neon Anvil', x: 0, y: 0,
    challenges: [
      { id: 'nf-merge', title: 'One Merge of the Tokenizer', prompt: 'Byte Pair Encoding, one step at a time (as in Karpathy\'s minbpe).\n\nWrite `most_common_pair(ids)` returning the most frequent adjacent pair (a tuple). On a tie, the pair that appears first wins.\n\nWrite `merge(ids, pair, new_id)` returning a new list where every occurrence of `pair` (left to right, no overlaps) is replaced by `new_id`.\n\nmost_common_pair([1, 2, 1, 2, 3]) → (1, 2)\nmerge([1, 2, 1, 2, 3], (1, 2), 99) → [99, 99, 3]',
        starter: 'def most_common_pair(ids):\n    pass\n\n\ndef merge(ids, pair, new_id):\n    pass\n',
        tests: 'assert most_common_pair([1, 2, 1, 2, 3]) == (1, 2)\nassert most_common_pair([5, 6, 7, 6, 7]) == (6, 7)\nassert most_common_pair([4, 4, 4]) == (4, 4)\nassert most_common_pair([1, 2, 3, 4]) == (1, 2), "ties: first pair wins"\nassert merge([1, 2, 1, 2, 3], (1, 2), 99) == [99, 99, 3]\nassert merge([4, 4, 4], (4, 4), 7) == [7, 4], "no overlapping merges"\nassert merge([1, 3], (1, 2), 9) == [1, 3]',
        hint: 'Count pairs with zip(ids, ids[1:]) into a dict (dicts keep insertion order, so ties keep the first). For merge, walk with an index i: if ids[i], ids[i+1] is the pair, append new_id and jump 2, else append ids[i] and step 1.',
        solution: 'def most_common_pair(ids):\n    counts = {}\n    for pair in zip(ids, ids[1:]):\n        counts[pair] = counts.get(pair, 0) + 1\n    return max(counts, key=counts.get)\n\n\ndef merge(ids, pair, new_id):\n    out, i = [], 0\n    while i < len(ids):\n        if i + 1 < len(ids) and (ids[i], ids[i + 1]) == pair:\n            out.append(new_id)\n            i += 2\n        else:\n            out.append(ids[i])\n            i += 1\n    return out\n' },
      { id: 'nf-softmax', title: 'The Croupier\'s Dial', prompt: 'Write `softmax(logits, temperature=1.0)` returning a list of probabilities that sum to 1. Divide every logit by the temperature first.\n\nSubtract the maximum before exponentiating so big logits do not overflow.\n\nThen write `greedy(logits)` returning the index of the most likely token.',
        starter: 'import math\n\n\ndef softmax(logits, temperature=1.0):\n    pass\n\n\ndef greedy(logits):\n    pass\n',
        tests: 'p = softmax([1.0, 2.0, 3.0])\nassert abs(sum(p) - 1) < 1e-9\nassert p[2] > p[1] > p[0]\ncold = softmax([1.0, 2.0, 3.0], temperature=0.1)\nhot = softmax([1.0, 2.0, 3.0], temperature=10)\nassert cold[2] > 0.99, "low temperature sharpens"\nassert max(hot) - min(hot) < 0.1, "high temperature flattens"\nbig = softmax([1000.0, 1001.0])\nassert abs(sum(big) - 1) < 1e-9, "must not overflow"\nassert greedy([0.1, 3.2, -1.0]) == 1',
        hint: 'scaled = [x / temperature for x in logits]; m = max(scaled); exps = [math.exp(x - m) for x in scaled]; divide each by sum(exps).',
        solution: 'import math\n\n\ndef softmax(logits, temperature=1.0):\n    scaled = [x / temperature for x in logits]\n    m = max(scaled)\n    exps = [math.exp(x - m) for x in scaled]\n    total = sum(exps)\n    return [e / total for e in exps]\n\n\ndef greedy(logits):\n    return max(range(len(logits)), key=lambda i: logits[i])\n' },
      { id: 'nf-trim', title: 'Fitting the Window', prompt: 'A chat must fit a token budget. Messages are dicts like {"role": "user", "content": "..."}. Count tokens roughly as `len(content) // 4 + 1` per message.\n\nWrite `fit(system, messages, budget)` returning the longest list of the MOST RECENT messages (in their original order) such that tokens(system) + tokens of the kept messages <= budget. The system message always stays and is not part of the returned list. Raise ValueError if even the system message does not fit.',
        starter: 'def tokens(msg):\n    return len(msg["content"]) // 4 + 1\n\n\ndef fit(system, messages, budget):\n    pass\n',
        tests: 'sys_m = {"role": "system", "content": "x" * 40}\nmsgs = [{"role": "user", "content": "a" * 40}, {"role": "assistant", "content": "b" * 40}, {"role": "user", "content": "c" * 40}]\nassert fit(sys_m, msgs, 1000) == msgs\nassert fit(sys_m, msgs, 33) == msgs[1:], "drops the oldest first"\nassert fit(sys_m, msgs, 11) == [], "only the system fits"\ntry:\n    fit(sys_m, msgs, 5)\n    assert False, "should raise"\nexcept ValueError:\n    pass',
        hint: 'Start from budget - tokens(system). Walk messages from the newest backwards, keep them while they fit, stop at the first that does not, then reverse what you kept.',
        solution: 'def tokens(msg):\n    return len(msg["content"]) // 4 + 1\n\n\ndef fit(system, messages, budget):\n    left = budget - tokens(system)\n    if left < 0:\n        raise ValueError("system prompt does not fit")\n    kept = []\n    for m in reversed(messages):\n        t = tokens(m)\n        if t > left:\n            break\n        kept.append(m)\n        left -= t\n    return kept[::-1]\n' },
    ],
  }],
  bosses: [
    { ...boss('nr-hawker', 'The Token Hawker', 'Who Sells You Words by the Gram', 'ai-hawker',
      'Under a dripping awning, a four-armed synthetic weighs your sentences on a brass scale. Every word costs. Every answer comes up a little short.',
      ['nr-tokens', 'nr-sampling', 'nr-api'], [
        hard('h1', 'A user\'s 10-message chat suddenly costs 5× more per reply than at the start. Most likely cause?', ['Each call re-sends the growing history, so input tokens keep climbing', 'Prices change by the minute', 'The model got bigger', 'Streaming doubles the price'], 'Trim, summarise or cache the stable prefix.'),
        hard('h2', 'Which raises the risk of odd, off-topic words in the output?', ['A high temperature with a wide top-p', 'A low temperature', 'A short system prompt', 'Pinning the model version'], 'Sampling from the long tail lets rare tokens through.'),
        hard('h3', 'A model reverses "lollipop" incorrectly but reverses "l-o-l-l-i-p-o-p" correctly. Why?', ['Hyphens split the word into single-letter tokens the model can actually see', 'Hyphens are magic words', 'The first call was rate limited', 'Temperature changed between calls'], 'Change the tokenization and the task gets easier.'),
        hard('h4', 'Your answer is cut off and the stop reason is max tokens. What changed nothing about this?', ['Lowering the temperature', 'Raising the output token limit', 'Asking for a shorter answer', 'Splitting the task into parts'], 'Temperature controls randomness, not length.'),
      ], 160, 26), field: true, x: 30, y: 33 } as Boss,
    {
      ...boss('nr-boss', 'Mirrorface', 'the Confident Liar', 'ai-mirrorface',
        'On the roof of the tallest noodle tower stands a simulant with a mirror for a face. It answers every question instantly, beautifully, and with total certainty. Some of the answers are even true.',
        ['nr-tokens', 'nr-making', 'nr-sampling', 'nr-limits', 'nr-prompt', 'nr-structure', 'nr-usage', 'nr-coding', 'nr-api'], [
          hard('h1', 'A support bot invents a refund policy that does not exist. The most effective fix is…', ['Put the real policy text in the context, instruct it to answer only from it and to say when it does not know', 'Raise the temperature', 'Use a bigger model and change nothing else', 'Add "do not lie" in capitals'], 'Grounding plus an allowed way out beats pleading.', undefined, S),
          hard('h2', 'Prompt: "Do not mention competitors." The bot keeps naming them. A better instruction?', ['Say what to do: "Recommend only our products; if asked about others, say you can only speak about ours." and explain why', 'Repeat "DO NOT" three times', 'Lower max tokens', 'Remove the system prompt'], 'Positive, explained instructions generalise better.', undefined, S),
          hard('h3', 'You ask for JSON and sometimes get prose before the JSON. The robust fix is…', ['Use structured outputs or a strict format with an example, and validate (and retry) in code', 'Hope it improves', 'Strip the first sentence always', 'Raise temperature to 1.5'], 'Never trust format without validation.', undefined, S),
          hard('h4', 'An agent "fixed" a bug and all tests pass, but you never saw the failing test first. Risk?', ['The tests may not cover the bug at all, so the fix is unproven', 'None: green means fixed', 'The agent will be slower next time', 'Git will reject the commit'], 'Reproduce first, then fix, then see it pass.', undefined, S),
          hard('h5', 'A thinking model solves a hard puzzle but takes 40 seconds. For a simple FAQ bot you should…', ['Use a faster, cheaper model; thinking is for problems that need it', 'Always use the thinking model', 'Raise its thinking budget further', 'Switch off streaming'], 'Match model cost to task difficulty.', undefined, S),
          hard('h6', 'Why can the model answer a question about a library released after its cutoff "convincingly"?', ['It generates plausible text from patterns, even without real knowledge', 'It secretly browses the web', 'It was retrained overnight', 'The library\'s docs are built into the tokenizer'], 'Plausible is not the same as known.', undefined, S),
          hard('h7', 'Which prompt layout gives the best answers over a 50-page document?', ['<document> first, then instructions, then the question at the end, asking for quotes first', 'Question first, document last, no tags', 'Document split randomly into the middle of the instructions', 'Only the question; the model has read it already'], 'Long input first, query last, quotes before answering.', undefined, S),
          order('h8', 'Order a sound AI-assisted coding loop for a new feature.', ['Ask the agent to read the relevant code and explain it', 'Agree on a written plan', 'Implement one small step', 'Run the tests and type checker', 'Review the diff yourself', 'Commit, then take the next step'], 'Explore, plan, code, verify, review, commit.', S),
        ], 240, 34),
    },
    {
      id: 'nr-jagged', name: 'The Jagged One', title: 'Who Proves Theorems and Fails to Count', x: 0, y: 0, hp: 300, hit: 34,
      pools: ['nr-limits', 'nr-making', 'nr-usage', 'nr-tokens'], sprite: 'ai-jagged', field: true, hidden: true,
      intro: 'In a flooded courtyard no map shows, a giant made of broken billboard glass recites proofs no human has finished, then forgets how many fingers it has. Behind it, a glidecar idles in the rain.',
      hard: ([
        hard('q1', 'A model aces an olympiad problem, then says 9.11 is bigger than 9.9. This shows…', ['Jagged capability: competence on hard tasks does not guarantee it on easy ones', 'The model is lying on purpose', 'A network fault', 'The temperature was 0'], 'Test the tasks you actually need.'),
        hard('q2', 'Best way to get an exact count of words in a long text?', ['Have the model write and run code (or count in your own code)', 'Ask it to "count carefully"', 'Ask three times and average', 'Raise max tokens'], 'Tools for exactness, language for language.'),
        hard('q3', 'A model trained on "A is B" often fails to answer "B is ?" from memory. This is known as…', ['The reversal curse', 'Overfitting to tokens', 'The lost middle', 'Prompt injection'], 'Knowledge in weights is directional and patchy.'),
        hard('q4', 'You need reliable dates for events from last month. What do you give the model?', ['A search tool or the source text', 'A higher temperature', 'A longer system prompt about honesty', 'Nothing; it knows'], 'Recent facts are outside the weights.'),
        hard('q5', 'Why can sycophancy be dangerous in code review by an AI?', ['It may approve flawed code because you sounded confident it was fine', 'It makes reviews slower', 'It always rejects code', 'It deletes comments'], 'Ask for problems explicitly, and do not lead the witness.'),
        hard('q6', 'Which phrase best reduces sycophantic flipping?', ['"If my objection is wrong, say so and explain why."', '"Agree with me."', '"Are you sure?" repeated', '"Be nice."'], 'Invite disagreement explicitly.'),
        hard('q7', 'A model writes working code in Python but stumbles in an obscure language. Why?', ['Far less training data exists for the obscure language', 'Obscure languages are banned', 'The tokenizer cannot read them at all', 'It is a rate limit'], 'Capability follows the data.'),
        hard('q8', 'Karpathy describes LLMs as "people spirits". He means…', ['A stochastic simulation of people, with superhuman memory in some ways and odd deficits in others', 'Literal ghosts in the GPU', 'A database of real people', 'A marketing slogan'], 'Useful framing: brilliant, forgetful, sometimes confidently wrong.'),
        hard('h1', 'What is the most honest summary of "will the model get this right?"', ['Measure it on examples of your real task; capability is uneven', 'Yes if the model is big', 'No, LLMs are always wrong', 'Ask the model to rate itself'], 'Evals, not vibes.'),
        hard('h2', 'Letter-counting fails, but spelling first then counting works. The general lesson?', ['Restructure the task into steps the model handles well', 'Use capitals', 'Use a different API key', 'Never ask about letters'], 'Prompting is often reshaping the problem.'),
        hard('h3', 'A model\'s confidence in its tone tells you…', ['Little about correctness: fluent text sounds confident either way', 'Exactly how correct it is', 'Its temperature', 'Its training date'], 'Verify claims, not tone.'),
        hard('h4', 'A colleague says "it failed once so LLMs can\'t do X". The better reply?', ['Try varied prompts and examples, measure across many cases, then decide', 'Agree and never try again', 'Use temperature 2', 'Ask the model if it can do X'], 'One sample is not an eval.'),
        hard('h5', 'Which is a "jagged" weak spot often seen in LLMs?', ['Precise spatial or character-level reasoning on text', 'Writing fluent summaries', 'Explaining common concepts', 'Translating common languages'], 'Fine-grained character work fights tokenization.'),
        hard('h6', 'Where does a model\'s apparent "memory" of you between chats come from in apps that have it?', ['A memory feature that stores notes and injects them into the context', 'The weights update after every chat', 'Your browser cookies are read by the model', 'There is no such feature anywhere'], 'Memory is context management, not learning.'),
      ] as Question[]).map(q => ({ ...q, id: `nr-jagged.${q.id}`, level: X })),
    },
  ],
};
