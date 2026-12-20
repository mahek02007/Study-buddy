import { Router } from 'express';
import * as quizController from '../controllers/quiz.controller.js';
import { aiRateLimit } from '../middleware/aiRateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createQuizSchema,
  generateAndSaveQuizSchema,
  listQuizzesQuerySchema,
  submitQuizSchema,
  updateQuizSchema,
} from '../validators/quiz.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listQuizzesQuerySchema), quizController.list);
router.post(
  '/generate',
  aiRateLimit,
  validateBody(generateAndSaveQuizSchema),
  quizController.generate,
);
router.post(
  '/:id/submit',
  aiRateLimit,
  validateParams(idParamSchema),
  validateBody(submitQuizSchema),
  quizController.submit,
);
router.get('/:id', validateParams(idParamSchema), quizController.getById);
router.post('/', validateBody(createQuizSchema), quizController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateQuizSchema),
  quizController.update,
);
router.delete('/:id', validateParams(idParamSchema), quizController.remove);

export default router;
