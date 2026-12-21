import * as analyticsService from '../services/analytics.service.js';

export const getOverview = async (req, res, next) => {
  try {
    const overview = await analyticsService.getStudentAnalyticsOverview(req.user.id);
    res.json({ success: true, data: overview });
  } catch (error) {
    next(error);
  }
};
