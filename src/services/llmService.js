/*
  Ollama-compatible LLM service with local fallback.

  Behavior:
  - If `OLLAMA_URL` is set, the service will POST to `${OLLAMA_URL}/api/generate` with the prompt.
  - If `OLLAMA_API_KEY` is set, it will be sent as a Bearer token.
  - If Ollama is not reachable or not configured, a small deterministic heuristic evaluator is used.

  This keeps the same external contract: `evaluateAnswer(answer)` returns
  { score: number(1-5), summary: string, improvement: string }
*/

const DEFAULT_MODEL = process.env.OLLAMA_MODEL || 'llama2';

async function callOllama(prompt) {
  const urlBase = process.env.OLLAMA_URL;
  if (!urlBase) throw new Error('OLLAMA_URL not configured');

  const url = urlBase.replace(/\/$/, '') + '/api/generate';
  const body = {
    model: DEFAULT_MODEL,
    prompt,
    max_tokens: 200,
    temperature: Number(process.env.OLLAMA_TEMPERATURE || 0.2)
  };

  const headers = { 'Content-Type': 'application/json' };
  if (process.env.OLLAMA_API_KEY) headers['Authorization'] = `Bearer ${process.env.OLLAMA_API_KEY}`;

  const resp = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Ollama error ${resp.status}: ${text}`);
  }

  const json = await resp.json();

  // Ollama responses can vary. Try common locations for text output.
  const candidates = [];
  if (typeof json.output === 'string') candidates.push(json.output);
  if (Array.isArray(json.output)) candidates.push(json.output.map(x => (x && x.text) || '').join('\n'));
  if (Array.isArray(json.content)) candidates.push(json.content.map(c => c.text || c.message || '').join('\n'));
  if (Array.isArray(json.choices)) candidates.push(json.choices.map(c => c.text || c.message?.content || '').join('\n'));
  if (json?.text) candidates.push(json.text);

  const text = candidates.find(Boolean) || JSON.stringify(json);
  return text.toString();
}

// Simple heuristic evaluator used as a fallback when Ollama isn't configured.
function heuristicEvaluate(answer) {
  const a = (answer || '').toLowerCase();

  // Score heuristics: presence of keywords and length
  let score = 1;
  const keywords = ['test', 'tests', 'tdd', 'unit', 'integration', 'ci', 'coverage', 'refactor', 'design', 'experience', 'performance', 'secure'];
  let hits = 0;
  for (const k of keywords) if (a.includes(k)) hits++;

  if (a.length > 300) score = 4;
  if (a.length > 600) score = 5;
  score = Math.max(score, Math.min(5, 1 + hits));

  const firstLine = answer.split(/[\.\n]/)[0].trim();
  const summary = firstLine.length ? firstLine.slice(0, 200) : 'No summary available.';

  let improvement = 'Provide a concrete example and measurable outcome.';
  if (!a || a.trim().length < 20) improvement = 'Expand your answer with specifics and examples.';
  else if (!/[A-Z]/.test(answer)) improvement = 'Add a short specific example (a project, metric, or outcome).';

  return { score, summary, improvement };
}

async function evaluateAnswer(answer) {
  if (!answer || typeof answer !== 'string') {
    throw Object.assign(new Error('Invalid answer input'), { status: 400 });
  }

  // Build a concise prompt requesting JSON output, similar to previous OpenAI prompt.
  const system = `You are an assistant that rates interview answers from 1 to 5. Return EXACTLY a JSON object with keys: score, summary, improvement.\n- score: integer 1..5 (5 best)\n- summary: one-line summary (no newlines)\n- improvement: one actionable suggestion (one sentence)\nDo not include extra text outside the JSON object.`;
  const user = `Evaluate the following candidate answer and output JSON only:\n---\n${answer}\n---`;
  const prompt = system + '\n\n' + user;

  // Try Ollama if configured
  if (process.env.OLLAMA_URL) {
    try {
      const text = await callOllama(prompt);
      // Extract JSON object from text
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      let parsed;
      if (jsonMatch) {
        try { parsed = JSON.parse(jsonMatch[0]); } catch (e) {
          const cleaned = jsonMatch[0].replace(/'/g, '"');
          parsed = JSON.parse(cleaned);
        }
      }
      if (parsed) {
        let score = Number(parsed.score || 0);
        if (!Number.isFinite(score)) score = 1;
        score = Math.max(1, Math.min(5, score));
        const summary = (parsed.summary || '').toString().replace(/\n/g, ' ').trim();
        const improvement = (parsed.improvement || '').toString().replace(/\n/g, ' ').trim();
        return { score, summary, improvement };
      }
      // If parsing failed, throw to fallback
      throw new Error('Failed to parse Ollama response as JSON');
    } catch (err) {
      console.warn('Ollama call failed, falling back to heuristic:', err.message);
      return heuristicEvaluate(answer);
    }
  }

  // Default fallback: heuristic evaluator
  return heuristicEvaluate(answer);
}

module.exports = { evaluateAnswer };
