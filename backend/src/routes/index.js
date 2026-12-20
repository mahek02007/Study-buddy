import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import aiRoutes from './ai.routes.js';
import subjectRoutes from './subject.routes.js';
import syllabusTopicRoutes from './syllabusTopic.routes.js';
import studyPlanRoutes from './studyPlan.routes.js';
import studySessionRoutes from './studySession.routes.js';
import quizRoutes from './quiz.routes.js';
import questionRoutes from './question.routes.js';
import quizAttemptRoutes from './quizAttempt.routes.js';
import studyMaterialRoutes from './studyMaterial.routes.js';
import flashcardRoutes from './flashcard.routes.js';
import reminderRoutes from './reminder.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/ai', aiRoutes);
router.use('/subjects', subjectRoutes);
router.use('/syllabus-topics', syllabusTopicRoutes);
router.use('/study-plans', studyPlanRoutes);
router.use('/study-sessions', studySessionRoutes);
router.use('/quizzes', quizRoutes);
router.use('/questions', questionRoutes);
router.use('/quiz-attempts', quizAttemptRoutes);
router.use('/study-materials', studyMaterialRoutes);
router.use('/flashcards', flashcardRoutes);
router.use('/reminders', reminderRoutes);

export default router;
