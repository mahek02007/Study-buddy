import { ApiError } from '../utils/ApiError.js';
import { ensureUserOwnsSubject } from '../utils/ownership.js';
import { requireDb } from '../utils/requireDb.js';
import { evaluateAnswerWithAi, generateQuizWithAi } from './ai/index.js';

const PUBLIC_QUESTION_SELECT = {
  id: true,
  questionText: true,
  questionType: true,
  options: true,
  quizId: true,
};

export const listQuizzes = async (userId, { subjectId, difficulty } = {}) => {
  const prisma = requireDb();
  return prisma.quiz.findMany({
    where: {
      subject: { userId },
      ...(subjectId ? { subjectId } : {}),
      ...(difficulty ? { difficulty } : {}),
    },
    orderBy: { createdAt: 'desc' },
    include: {
      subject: { select: { id: true, name: true } },
      material: { select: { id: true, fileName: true } },
      attempts: {
        orderBy: { completedAt: 'desc' },
        take: 1,
        select: {
          id: true,
          score: true,
          totalQuestions: true,
          percentage: true,
          completedAt: true,
        },
      },
      _count: { select: { questions: true, attempts: true } },
    },
  });
};

export const getQuizById = async (userId, id) => {
  const prisma = requireDb();
  const quiz = await prisma.quiz.findFirst({
    where: { id, subject: { userId } },
    include: {
      subject: { select: { id: true, name: true } },
      material: { select: { id: true, fileName: true } },
      questions: {
        select: PUBLIC_QUESTION_SELECT,
      },
      attempts: {
        orderBy: { completedAt: 'desc' },
      },
    },
  });
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }
  return quiz;
};

export const generateAndSaveQuiz = async (user, input) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, input.subjectId, user.id);

  const generated = await generateQuizWithAi(user, {
    subjectId: input.subjectId,
    syllabusTopicId: input.syllabusTopicId || undefined,
    materialId: input.materialId || undefined,
    topicTitle: input.topicTitle,
    difficulty: input.difficulty,
    questionCount: input.questionCount,
    questionType: input.questionType,
  });

  const savedQuiz = await prisma.quiz.create({
    data: {
      title: input.title || generated.title,
      topicTitle: generated.topicTitle,
      subjectId: input.subjectId,
      materialId: input.materialId || null,
      difficulty: input.difficulty,
      questionType: input.questionType,
      questions: {
        create: generated.questions.map((q) => ({
          questionText: q.questionText,
          questionType: q.questionType,
          options: q.options ?? null,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        })),
      },
    },
    include: {
      subject: { select: { id: true, name: true } },
      material: { select: { id: true, fileName: true } },
      questions: {
        select: PUBLIC_QUESTION_SELECT,
      },
      attempts: {
        orderBy: { completedAt: 'desc' },
      },
      _count: { select: { questions: true, attempts: true } },
    },
  });

  return savedQuiz;
};

const normalizeAnswer = (value) => String(value ?? '').trim().toLowerCase();

export const submitQuizAttempt = async (user, quizId, { answers }) => {
  const prisma = requireDb();
  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, subject: { userId: user.id } },
    include: {
      subject: { select: { id: true, name: true } },
      questions: true,
    },
  });

  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }
  if (quiz.questions.length === 0) {
    throw new ApiError(400, 'This quiz has no questions to evaluate.');
  }

  const answerMap = new Map(answers.map((a) => [a.questionId, a.studentAnswer]));

  const evaluatedResults = await Promise.all(
    quiz.questions.map(async (question) => {
      const studentAnswer = String(answerMap.get(question.id) ?? '').trim();

      if (question.questionType === 'SHORT_ANSWER') {
        if (!studentAnswer) {
          return {
            questionId: question.id,
            questionText: question.questionText,
            questionType: question.questionType,
            options: question.options,
            studentAnswer: '',
            correctAnswer: question.correctAnswer,
            explanation: question.explanation || '',
            isCorrect: false,
            score: 0,
            feedback: 'No answer was submitted for this question.',
            keyMissingPoints: ['Complete response required'],
            improvedAnswer: question.correctAnswer,
          };
        }

        const evalRes = await evaluateAnswerWithAi(user, {
          questionText: question.questionText,
          correctAnswer: question.correctAnswer,
          studentAnswer,
          questionType: 'SHORT_ANSWER',
        });

        return {
          questionId: question.id,
          questionText: question.questionText,
          questionType: question.questionType,
          options: question.options,
          studentAnswer,
          correctAnswer: question.correctAnswer,
          explanation: question.explanation || '',
          isCorrect: evalRes.isCorrect,
          score: Math.round(evalRes.score),
          feedback: evalRes.feedback,
          keyMissingPoints: evalRes.keyMissingPoints || [],
          improvedAnswer: evalRes.improvedAnswer,
        };
      }

      // Deterministic evaluation for MULTIPLE_CHOICE / TRUE_FALSE
      const isCorrect =
        studentAnswer.length > 0 &&
        normalizeAnswer(studentAnswer) === normalizeAnswer(question.correctAnswer);

      return {
        questionId: question.id,
        questionText: question.questionText,
        questionType: question.questionType,
        options: question.options,
        studentAnswer,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation || '',
        isCorrect,
        score: isCorrect ? 100 : 0,
        feedback: isCorrect
          ? 'Correct answer!'
          : studentAnswer
            ? `You selected "${studentAnswer}", while the correct answer is "${question.correctAnswer}".`
            : 'No option was selected.',
        keyMissingPoints: [],
        improvedAnswer: null,
      };
    }),
  );

  const totalQuestions = evaluatedResults.length;
  const correctCount = evaluatedResults.filter((r) => r.isCorrect).length;
  const percentage = Math.round(
    evaluatedResults.reduce((sum, r) => sum + r.score, 0) / totalQuestions,
  );

  const attempt = await prisma.quizAttempt.create({
    data: {
      quizId: quiz.id,
      score: correctCount,
      totalQuestions,
      percentage,
      results: evaluatedResults,
    },
    include: {
      quiz: {
        select: {
          id: true,
          title: true,
          topicTitle: true,
          difficulty: true,
          questionType: true,
          subject: { select: { id: true, name: true } },
        },
      },
    },
  });

  return attempt;
};

export const createQuiz = async (userId, data) => {
  const prisma = requireDb();
  await ensureUserOwnsSubject(prisma, data.subjectId, userId);
  return prisma.quiz.create({ data });
};

export const updateQuiz = async (userId, id, data) => {
  const prisma = requireDb();
  const existing = await prisma.quiz.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Quiz not found.');
  }
  return prisma.quiz.update({ where: { id }, data });
};

export const deleteQuiz = async (userId, id) => {
  const prisma = requireDb();
  const existing = await prisma.quiz.findFirst({
    where: { id, subject: { userId } },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError(404, 'Quiz not found.');
  }
  await prisma.quiz.delete({ where: { id } });
};
