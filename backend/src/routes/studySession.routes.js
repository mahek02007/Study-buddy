import { Router } from 'express';
import * as studySessionController from '../controllers/studySession.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createStudySessionSchema,
  listStudySessionsQuerySchema,
  updateStudySessionSchema,
} from '../validators/study.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listStudySessionsQuerySchema), studySessionController.list);
router.get('/:id', validateParams(idParamSchema), studySessionController.getById);
router.post('/', validateBody(createStudySessionSchema), studySessionController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateStudySessionSchema),
  studySessionController.update,
);
router.delete('/:id', validateParams(idParamSchema), studySessionController.remove);

export default router;
