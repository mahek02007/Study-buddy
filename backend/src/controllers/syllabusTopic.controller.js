import * as syllabusTopicService from '../services/syllabusTopic.service.js';

export const list = async (req, res, next) => {
  try {
    const items = await syllabusTopicService.listSyllabusTopics(req.user.id, req.validatedQuery);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const item = await syllabusTopicService.getSyllabusTopicById(
      req.user.id,
      req.validatedParams.id,
    );
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const item = await syllabusTopicService.createSyllabusTopic(req.user.id, req.validatedBody);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const item = await syllabusTopicService.updateSyllabusTopic(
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
    await syllabusTopicService.deleteSyllabusTopic(req.user.id, req.validatedParams.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
