const express = require('express');
const router = express.Router();
const { validateRank } = require('../utils/validate');
const { evaluateAnswer } = require('../services/llmService');

// POST /rank-candidates
router.post('/', async (req, res, next) => {
  try {
    const validationError = validateRank(req.body);
    if (validationError) return res.status(400).json({ error: validationError });

    const { answers } = req.body;

    // Evaluate all answers in parallel. Individual failures fall back to a default low score.
    const evaluations = await Promise.all(
      answers.map((a) =>
        evaluateAnswer(a).catch((e) => {
          return { score: 1, summary: 'Evaluation failed', improvement: 'Retry evaluation' };
        })
      )
    );

    const ranked = evaluations
      .map((ev, i) => ({ answer: answers[i], score: ev.score, summary: ev.summary, improvement: ev.improvement }))
      .sort((a, b) => b.score - a.score);

    return res.json({ ranked });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
