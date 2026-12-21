import * as evaluationService from '../services/evaluation.service.js';

export const list = async (req, res, next) => {
  try {
    const items = await evaluationService.listEvaluations(req.user.id, req.validatedQuery);
    res.json({ success: true, data: items });
  } catch (error) {
    next(error);
  }
};

export const getById = async (req, res, next) => {
  try {
    const item = await evaluationService.getEvaluationById(req.user.id, req.validatedParams.id);
    res.json({ success: true, data: item });
  } catch (error) {
    next(error);
  }
};

export const evaluate = async (req, res, next) => {
  try {
    const created = await evaluationService.evaluateAndSaveAnswer(req.user, req.validatedBody);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req, res, next) => {
  try {
    await evaluationService.deleteEvaluation(req.user.id, req.validatedParams.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
