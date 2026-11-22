// The Neon Path's brutal sets: what a great enemy asks a Tracer who walks in unprepared.
// Correct but obscure. Every Python snippet is run by `npm run check` and must print the first option.
import type { Question } from '../types';
import { hard } from '../dsl';

const B = (boss: string) => (n: number) => `brutal.${boss}.${n}`;
const nr = B('nr-boss'), mv = B('mv-boss'), zs = B('zs-boss');
const X = 'expert' as const;

export const LLM_BRUTAL: Record<string, Question[]> = {
  'nr-boss': [
    hard(nr(1), 'What is printed? (softmax with temperature, rounded)', ['[0.0, 0.0, 1.0]', '[0.09, 0.24, 0.67]', '[0.33, 0.33, 0.33]', '[0.0, 0.5, 0.5]'], 'Dividing logits by 0.05 multiplies their gaps by 20: the largest logit takes essentially all the probability.', 'import math\nl = [1.0, 2.0, 3.0]\nt = 0.05\ne = [math.exp(x / t - max(l) / t) for x in l]\nprint([round(x / sum(e), 2) for x in e])', X),
    hard(nr(2), 'In GPT-2\'s byte-level BPE, how many base tokens exist before any merge?', ['256, one per byte value', '26, one per letter', '128, one per ASCII character', '65 536, one per UTF-16 unit'], 'Starting from bytes means any text can be encoded, with no unknown token.', undefined, X),
    hard(nr(3), 'What is printed?', ['[(1, 2), (2, 1), (1, 2)]', '[(1, 2), (1, 2)]', '[(1, 2)]', '[(2, 1)]'], 'zip(ids, ids[1:]) yields every adjacent pair, overlaps included: the raw material of BPE counting.', 'ids = [1, 2, 1, 2]\nprint(list(zip(ids, ids[1:])))', X),
    hard(nr(4), 'GPT-2 was released in stages during 2019. How many parameters did the largest version have?', ['About 1.5 billion', 'About 175 billion', 'About 117 million', 'About 1 trillion'], '175 billion was GPT-3 (2020); 117 million was the original GPT (2018).', undefined, X),
    hard(nr(5), 'With top-k = 1 sampling, the model\'s choice at each step is…', ['Identical to greedy decoding: always the single most likely token', 'Uniformly random', 'The second most likely token', 'The least likely token'], 'Temperature no longer matters once only one candidate is left.', undefined, X),
    hard(nr(6), 'Why did early GPT models handle arithmetic on numbers like 127+677 inconsistently?', ['Numbers were split into irregular multi-digit tokens, so digits did not line up', 'Arithmetic was removed from training data', 'GPUs cannot add', 'The context window was one token'], 'Some later tokenizers split digits individually for this reason.', undefined, X),
    hard(nr(7), 'What is printed? (rough English token estimate)', ['11', '44', '8', '4'], 'At about 4 characters per token, 44 characters is roughly 11 tokens. Real tokenizers vary, so measure when it matters.', 's = "The quick brown fox jumps over the lazy dog."\nprint(len(s) // 4)', X),
    hard(nr(8), 'Which special-token pattern marks the end of a document in GPT-2\'s training data?', ['<|endoftext|>', '[SEP]', '</s>', '<eos>'], 'Other model families use their own markers such as </s>.', undefined, X),
  ],
  'mv-boss': [
    hard(mv(1), 'What is printed? (cosine similarity, rounded)', ['0.707', '1.0', '0.5', '0.0'], 'The vectors are 45° apart: cos 45° ≈ 0.707.', 'import math\na, b = [1, 0], [1, 1]\ndot = sum(x * y for x, y in zip(a, b))\nprint(round(dot / (math.hypot(*a) * math.hypot(*b)), 3))', X),
    hard(mv(2), 'In Anthropic\'s Contextual Retrieval study, contextual embeddings plus contextual BM25 cut failed retrievals (top 20) by roughly…', ['49%', '5%', '99%', '0%'], 'Adding reranking brought the reduction to about 67%.', undefined, X),
    hard(mv(3), 'BM25 scores a term higher when…', ['It appears in the document but is rare across the collection (high IDF)', 'It appears in every document', 'It is a stop word', 'The document is very long'], 'TF saturates and IDF rewards rare terms; length normalisation penalises long documents.', undefined, X),
    hard(mv(4), 'What is printed? (chunk starts with size 4 and overlap 1 over 10 tokens)', ['[0, 3, 6]', '[0, 4, 8]', '[0, 1, 2, 3]', '[0, 3, 6, 9]'], 'Step = size - overlap = 3; a chunk starting at 6 already reaches the end (6 + 4 >= 10).', 'n, size, overlap = 10, 4, 1\nstarts, s = [], 0\nwhile True:\n    starts.append(s)\n    if s + size >= n:\n        break\n    s += size - overlap\nprint(starts)', X),
    hard(mv(5), 'In an MCP server, which primitive is meant to be controlled by the user (e.g. chosen from a menu) rather than invoked by the model?', ['Prompts', 'Tools', 'Sampling', 'Roots'], 'Tools are model-controlled; resources are application-controlled; prompts are user-controlled templates.', undefined, X),
    hard(mv(6), 'Reciprocal Rank Fusion merges result lists by summing, for each document…', ['1 / (k + rank) across the lists', 'The raw similarity scores', 'The document lengths', 'The number of lists it is missing from'], 'It ignores incomparable score scales and uses only ranks, which suits hybrid search.', undefined, X),
    hard(mv(7), 'In Karpathy\'s LLM Wiki gist, at roughly what scale does a plain index.md still work without embedding-based search?', ['About 100 sources and hundreds of pages', 'About 10 pages', 'Millions of documents', 'It never works without embeddings'], 'Beyond that, a local search tool (he mentions qmd, with hybrid BM25/vector search) helps.', undefined, X),
    hard(mv(8), 'In Anthropic\'s "Building effective agents", splitting a task into independent subtasks run in parallel is called…', ['Sectioning (a form of parallelization)', 'Routing', 'Voting', 'Evaluator-optimizer'], 'Voting runs the same task several times; sectioning runs different parts at once.', undefined, X),
  ],
  'zs-boss': [
    hard(zs(1), 'What is printed? (scaled dot-product score)', ['4.0', '8.0', '2.0', '16.0'], 'The dot product is 8 and the dimension is 4, so the score is 8 / √4 = 4.', 'import math\nq = [1, 1, 1, 1]\nk = [2, 2, 2, 2]\nprint(sum(a * b for a, b in zip(q, k)) / math.sqrt(len(q)))', X),
    hard(zs(2), 'In the original "Attention Is All You Need" base model, how many attention heads did each layer have?', ['8', '12', '96', '1'], 'd_model was 512, split across 8 heads of 64 dimensions each.', undefined, X),
    hard(zs(3), 'What is printed? (KV cache memory, in GiB, for one sequence in 16-bit precision)', ['2.0', '4.0', '1.0', '0.5'], 'Keys and values (2) × 16 layers × 4096 dims × 8192 tokens × 2 bytes = 2 147 483 648 bytes = 2 GiB, for one sequence. Long contexts eat GPU memory.', 'layers, dim, tokens, bytes_ = 16, 4096, 8192, 2\nprint(2 * layers * dim * tokens * bytes_ / 2**30)', X),
    hard(zs(4), 'Chinchilla-optimal training for a 70-billion-parameter model uses roughly how many tokens?', ['1.4 trillion', '70 billion', '300 billion', '70 trillion'], 'About 20 tokens per parameter: 70B × 20 = 1.4T, which is what Chinchilla itself used.', undefined, X),
    hard(zs(5), 'In LoRA, a weight update to a d × d matrix is represented as…', ['The product of two small matrices B (d × r) and A (r × d) with rank r much smaller than d', 'A full d × d matrix', 'A single scalar', 'A new tokenizer'], 'Only A and B are trained; W stays frozen.', undefined, X),
    hard(zs(6), 'What is printed? (parameters of LoRA vs full update for one 4096 × 4096 matrix with rank 8)', ['65536 16777216', '4096 4096', '8 4096', '16777216 65536'], 'r × (d + d) = 8 × 8192 = 65 536 trainable numbers instead of 16 777 216.', 'd, r = 4096, 8\nprint(r * (d + d), d * d)', X),
    hard(zs(7), 'Simon Willison\'s "lethal trifecta" for AI agents does NOT include which item?', ['A high sampling temperature', 'Access to private data', 'Exposure to untrusted content', 'The ability to communicate externally'], 'The three legs are data, untrusted content and an exfiltration channel.', undefined, X),
    hard(zs(8), 'In speculative decoding, if the large model rejects a drafted token, what happens?', ['The large model\'s own token replaces it and the rest of that draft is discarded', 'The whole answer restarts', 'The draft is accepted anyway', 'The request fails'], 'Verified outputs match what the large model would have produced.', undefined, X),
  ],
};
