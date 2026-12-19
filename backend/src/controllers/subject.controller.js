import * as subjectService from '../services/subject.service.js';

export const list = async (req, res, next) => {
  try {
    const items = await subjectService.listSubjects(req.user.id);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const item = await subjectService.getSubjectById(req.user.id, req.validatedParams.id);
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const item = await subjectService.createSubject(req.user.id, req.validatedBody);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const item = await subjectService.updateSubject(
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
    await subjectService.deleteSubject(req.user.id, req.validatedParams.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
