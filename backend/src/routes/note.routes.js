import { Router } from 'express';
import * as noteController from '../controllers/note.controller.js';
import { aiRateLimit } from '../middleware/aiRateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createNoteSchema,
  generateAndSaveNoteSchema,
  listNotesQuerySchema,
  updateNoteSchema,
} from '../validators/note.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listNotesQuerySchema), noteController.list);
router.post('/generate', aiRateLimit, validateBody(generateAndSaveNoteSchema), noteController.generate);
router.get('/:id', validateParams(idParamSchema), noteController.getById);
router.post('/', validateBody(createNoteSchema), noteController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateNoteSchema),
  noteController.update,
);
router.delete('/:id', validateParams(idParamSchema), noteController.remove);

export default router;
