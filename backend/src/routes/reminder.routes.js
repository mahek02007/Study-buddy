import { Router } from 'express';
import * as reminderController from '../controllers/reminder.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createReminderSchema,
  listRemindersQuerySchema,
  updateReminderSchema,
} from '../validators/resource.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(listRemindersQuerySchema), reminderController.list);
router.get('/:id', validateParams(idParamSchema), reminderController.getById);
router.post('/', validateBody(createReminderSchema), reminderController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateReminderSchema),
  reminderController.update,
);
router.delete('/:id', validateParams(idParamSchema), reminderController.remove);

export default router;
