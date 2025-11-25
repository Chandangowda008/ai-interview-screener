// Simple request validators. Keep these small and easy to extend.

function validateEvaluate(body) {
  if (!body || typeof body !== 'object') return 'Body must be a JSON object';
  if (!('answer' in body)) return 'Missing required field: answer';
  if (typeof body.answer !== 'string' || body.answer.trim().length === 0) return 'answer must be a non-empty string';
  return null;
}

function validateRank(body) {
  if (!body || typeof body !== 'object') return 'Body must be a JSON object';
  if (!('answers' in body)) return 'Missing required field: answers';
  if (!Array.isArray(body.answers)) return 'answers must be an array of strings';
  if (body.answers.length === 0) return 'answers must contain at least one item';
  for (const a of body.answers) {
    if (typeof a !== 'string') return 'each answer must be a string';
  }
  return null;
}

module.exports = { validateEvaluate, validateRank };
