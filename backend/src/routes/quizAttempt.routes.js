import { Router } from 'express';
import * as quizAttemptController from '../controllers/quizAttempt.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createQuizAttemptSchema,
  listQuizAttemptsQuerySchema,
} from '../validators/quiz.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listQuizAttemptsQuerySchema), quizAttemptController.list);
router.get('/:id', validateParams(idParamSchema), quizAttemptController.getById);
router.post('/', validateBody(createQuizAttemptSchema), quizAttemptController.create);
router.delete('/:id', validateParams(idParamSchema), quizAttemptController.remove);

export default router;
