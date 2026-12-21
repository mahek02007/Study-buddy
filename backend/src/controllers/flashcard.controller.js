import * as flashcardService from '../services/flashcard.service.js';

export const list = async (req, res, next) => {
  try {
    const items = await flashcardService.listFlashcards(req.user.id, req.validatedQuery);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const item = await flashcardService.getFlashcardById(req.user.id, req.validatedParams.id);
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const item = await flashcardService.createFlashcard(req.user.id, req.validatedBody);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const generate = async (req, res, next) => {
  try {
    const cards = await flashcardService.generateAndSaveFlashcards(req.user, req.validatedBody);
    res.status(201).json({ success: true, data: cards });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const item = await flashcardService.updateFlashcard(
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
    await flashcardService.deleteFlashcard(req.user.id, req.validatedParams.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
