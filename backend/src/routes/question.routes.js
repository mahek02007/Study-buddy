import { Router } from 'express';
import * as questionController from '../controllers/question.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createQuestionSchema,
  listQuestionsQuerySchema,
  updateQuestionSchema,
} from '../validators/quiz.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listQuestionsQuerySchema), questionController.list);
router.get('/:id', validateParams(idParamSchema), questionController.getById);
router.post('/', validateBody(createQuestionSchema), questionController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateQuestionSchema),
  questionController.update,
);
router.delete('/:id', validateParams(idParamSchema), questionController.remove);

export default router;
