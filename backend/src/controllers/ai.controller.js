import * as aiService from '../services/ai/index.js';

export const getStatus = (_req, res) => {
  res.json({ success: true, data: aiService.getAiPublicStatus() });
};

export const testConnection = async (_req, res, next) => {
  try {
    const result = await aiService.testAiConnection();
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const generateQuiz = async (req, res, next) => {
  try {
    const result = await aiService.generateQuizWithAi(req.user, req.validatedBody);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const evaluateAnswer = async (req, res, next) => {
  try {
    const result = await aiService.evaluateAnswerWithAi(req.user, req.validatedBody);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const tutor = async (req, res, next) => {
  try {
    const result = await aiService.askTutorWithAi(req.user, req.validatedBody);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const generateNotes = async (req, res, next) => {
  try {
    const result = await aiService.generateNotesWithAi(req.user, req.validatedBody);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const generateFlashcards = async (req, res, next) => {
  try {
    const result = await aiService.generateFlashcardsWithAi(req.user, req.validatedBody);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
