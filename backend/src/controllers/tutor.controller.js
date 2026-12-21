import * as tutorService from '../services/tutor.service.js';

export const list = async (req, res, next) => {
  try {
    const items = await tutorService.listConversations(req.user.id, req.validatedQuery);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const item = await tutorService.getConversationById(req.user.id, req.validatedParams.id);
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const created = await tutorService.createConversation(req.user.id, req.validatedBody);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const result = await tutorService.sendMessageToConversation(
      req.user,
      req.validatedParams.id,
      req.validatedBody,
    );
    res.status(201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    await tutorService.deleteConversation(req.user.id, req.validatedParams.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
