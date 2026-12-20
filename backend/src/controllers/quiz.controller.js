import * as quizService from '../services/quiz.service.js';

export const list = async (req, res, next) => {
  try {
    const items = await quizService.listQuizzes(req.user.id, req.validatedQuery);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const item = await quizService.getQuizById(req.user.id, req.validatedParams.id);
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const generate = async (req, res, next) => {
  try {
    const quiz = await quizService.generateAndSaveQuiz(req.user, req.validatedBody);
    res.status(201).json({ success: true, data: quiz });
  } catch (error) {
    next(error);
  }
};

export const submit = async (req, res, next) => {
  try {
    const attempt = await quizService.submitQuizAttempt(
      req.user,
      req.validatedParams.id,
      req.validatedBody,
    );
    res.status(201).json({ success: true, data: attempt });
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const item = await quizService.createQuiz(req.user.id, req.validatedBody);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const item = await quizService.updateQuiz(
      req.user.id,
      req.validatedParams.id,
      req.validatedBody,
    );
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    await quizService.deleteQuiz(req.user.id, req.validatedParams.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
