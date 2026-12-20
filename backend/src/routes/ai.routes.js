import { Router } from 'express';
import * as aiController from '../controllers/ai.controller.js';
import { aiRateLimit } from '../middleware/aiRateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  evaluateAnswerRequestSchema,
  generateFlashcardsRequestSchema,
  generateNotesRequestSchema,
  generateQuizRequestSchema,
  tutorRequestSchema,
} from '../services/ai/aiSchemas.js';

const router = Router();

router.use(requireAuth);

router.get('/status', aiController.getStatus);
router.post('/test-connection', aiRateLimit, aiController.testConnection);
router.post(
  '/generate-quiz',
  aiRateLimit,
  validateBody(generateQuizRequestSchema),
  aiController.generateQuiz,
);
router.post(
  '/evaluate-answer',
  aiRateLimit,
  validateBody(evaluateAnswerRequestSchema),
  aiController.evaluateAnswer,
);
router.post('/tutor', aiRateLimit, validateBody(tutorRequestSchema), aiController.tutor);
router.post(
  '/generate-notes',
  aiRateLimit,
  validateBody(generateNotesRequestSchema),
  aiController.generateNotes,
);
router.post(
  '/generate-flashcards',
  aiRateLimit,
  validateBody(generateFlashcardsRequestSchema),
  aiController.generateFlashcards,
);

export default router;
