import { Router } from 'express';
import * as evaluationController from '../controllers/evaluation.controller.js';
import { aiRateLimit } from '../middleware/aiRateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createEvaluationSchema,
  listEvaluationsQuerySchema,
} from '../validators/evaluation.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listEvaluationsQuerySchema), evaluationController.list);
router.post(
  '/',
  aiRateLimit,
  validateBody(createEvaluationSchema),
  evaluationController.evaluate,
);
router.get('/:id', validateParams(idParamSchema), evaluationController.getById);
router.delete('/:id', validateParams(idParamSchema), evaluationController.remove);

export default router;
