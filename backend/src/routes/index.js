import { Router } from 'express';
import healthRoutes from './health.routes.js';

const router = Router();

router.use('/health', healthRoutes);

// Future feature modules will be mounted here:
// router.use('/auth', authRoutes);
// router.use('/ai', aiRoutes);
// router.use('/notes', notesRoutes);
// router.use('/quizzes', quizzesRoutes);
// router.use('/analytics', analyticsRoutes);

export default router;
