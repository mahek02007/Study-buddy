import { Router } from 'express';
import * as subjectController from '../controllers/subject.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams } from '../middleware/validate.js';
import {
  createSubjectSchema,
  idParamSchema,
  updateSubjectSchema,
} from '../validators/subject.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', subjectController.list);
router.get('/:id', validateParams(idParamSchema), subjectController.getById);
router.post('/', validateBody(createSubjectSchema), subjectController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateSubjectSchema),
  subjectController.update,
);
router.delete('/:id', validateParams(idParamSchema), subjectController.remove);

export default router;
