import * as studyPlanService from '../services/studyPlan.service.js';

export const list = async (req, res, next) => {
  try {
    const { plans, summary } = await studyPlanService.listStudyPlans(
      req.user.id,
      req.validatedQuery,
    );
    res.json({ success: true, data: plans, summary });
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

export const generate = async (req, res, next) => {
  try {
    const result = await studyPlanService.generateTimetable(req.user.id, req.validatedBody);
    res.status(result.generated ? 201 : 200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const reorganize = async (req, res, next) => {
  try {
    const result = await studyPlanService.reorganizeMissed(req.user.id, req.validatedBody);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};
