import { Router } from 'express';
import * as flashcardController from '../controllers/flashcard.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createFlashcardSchema,
  subjectFilterQuerySchema,
  updateFlashcardSchema,
} from '../validators/resource.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(subjectFilterQuerySchema), flashcardController.list);
router.get('/:id', validateParams(idParamSchema), flashcardController.getById);
router.post('/', validateBody(createFlashcardSchema), flashcardController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateFlashcardSchema),
  flashcardController.update,
);
router.delete('/:id', validateParams(idParamSchema), flashcardController.remove);

export default router;
