import { Router } from 'express';
import * as flashcardController from '../controllers/flashcard.controller.js';
import { aiRateLimit } from '../middleware/aiRateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createFlashcardSchema,
  generateAndSaveFlashcardsSchema,
  listFlashcardsQuerySchema,
  updateFlashcardSchema,
} from '../validators/resource.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listFlashcardsQuerySchema), flashcardController.list);
router.post(
  '/generate',
  aiRateLimit,
  validateBody(generateAndSaveFlashcardsSchema),
  flashcardController.generate,
);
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
