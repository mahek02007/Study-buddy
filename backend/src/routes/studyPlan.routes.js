import { Router } from 'express';
import * as studyPlanController from '../controllers/studyPlan.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createStudyPlanSchema,
  generateTimetableSchema,
  listStudyPlansQuerySchema,
  reorganizeMissedSchema,
  updateStudyPlanSchema,
} from '../validators/study.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listStudyPlansQuerySchema), studyPlanController.list);
router.post('/generate', validateBody(generateTimetableSchema), studyPlanController.generate);
router.post('/reorganize', validateBody(reorganizeMissedSchema), studyPlanController.reorganize);
router.get('/:id', validateParams(idParamSchema), studyPlanController.getById);
router.post('/', validateBody(createStudyPlanSchema), studyPlanController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateStudyPlanSchema),
  studyPlanController.update,
);
router.delete('/:id', validateParams(idParamSchema), studyPlanController.remove);

export default router;
