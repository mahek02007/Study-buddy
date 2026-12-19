import { Router } from 'express';
import * as syllabusTopicController from '../controllers/syllabusTopic.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import {
  createSyllabusTopicSchema,
  idParamSchema,
  listSyllabusTopicsQuerySchema,
  updateSyllabusTopicSchema,
} from '../validators/subject.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listSyllabusTopicsQuerySchema), syllabusTopicController.list);
router.get('/:id', validateParams(idParamSchema), syllabusTopicController.getById);
router.post('/', validateBody(createSyllabusTopicSchema), syllabusTopicController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateSyllabusTopicSchema),
  syllabusTopicController.update,
);
router.delete('/:id', validateParams(idParamSchema), syllabusTopicController.remove);

export default router;
