import { Router } from 'express';
import * as tutorController from '../controllers/tutor.controller.js';
import { aiRateLimit } from '../middleware/aiRateLimit.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createConversationSchema,
  listConversationsQuerySchema,
  sendTutorMessageSchema,
} from '../validators/tutor.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/conversations', validateQuery(listConversationsQuerySchema), tutorController.list);
router.post('/conversations', validateBody(createConversationSchema), tutorController.create);
router.get('/conversations/:id', validateParams(idParamSchema), tutorController.getById);
router.post(
  '/conversations/:id/messages',
  aiRateLimit,
  validateParams(idParamSchema),
  validateBody(sendTutorMessageSchema),
  tutorController.sendMessage,
);
router.delete('/conversations/:id', validateParams(idParamSchema), tutorController.remove);

export default router;
