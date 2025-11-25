const express = require('express');
const router = express.Router();
const { validateEvaluate } = require('../utils/validate');
const { evaluateAnswer } = require('../services/llmService');

// POST /evaluate-answer
router.post('/', async (req, res, next) => {
  try {
    const validationError = validateEvaluate(req.body);
    if (validationError) return res.status(400).json({ error: validationError });

    const { answer } = req.body;
    const result = await evaluateAnswer(answer);
    // result is { score, summary, improvement }
    return res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
