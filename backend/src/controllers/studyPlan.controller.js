import * as studyPlanService from '../services/studyPlan.service.js';

export const list = async (req, res, next) => {
  try {
    const items = await studyPlanService.listStudyPlans(req.user.id, req.validatedQuery);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const item = await studyPlanService.getStudyPlanById(req.user.id, req.validatedParams.id);
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const create = async (req, res, next) => {
  try {
    const item = await studyPlanService.createStudyPlan(req.user.id, req.validatedBody);
    res.status(201).json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const update = async (req, res, next) => {
  try {
    const item = await studyPlanService.updateStudyPlan(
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
    await studyPlanService.deleteStudyPlan(req.user.id, req.validatedParams.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
