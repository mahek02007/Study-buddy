import { Router } from 'express';
import * as studyMaterialController from '../controllers/studyMaterial.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadSinglePdf } from '../middleware/upload.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/subject.validator.js';
import {
  createStudyMaterialSchema,
  subjectFilterQuerySchema,
  updateStudyMaterialSchema,
} from '../validators/resource.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/', validateQuery(subjectFilterQuerySchema), studyMaterialController.list);
router.post('/upload', uploadSinglePdf, studyMaterialController.uploadPdf);
router.get('/:id/download', validateParams(idParamSchema), studyMaterialController.download);
router.get('/:id', validateParams(idParamSchema), studyMaterialController.getById);
router.post('/', validateBody(createStudyMaterialSchema), studyMaterialController.create);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateStudyMaterialSchema),
  studyMaterialController.update,
);
router.delete('/:id', validateParams(idParamSchema), studyMaterialController.remove);

export default router;
