import { Router } from 'express';
import { Candidate, CANDIDATE_STATUSES } from '../models/Candidate.js';

export const statsRouter = Router();

statsRouter.get('/', async (_req, res, next) => {
  try {
    const grouped = await Candidate.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const byStatus = Object.fromEntries(CANDIDATE_STATUSES.map((status) => [status, 0]));
    for (const item of grouped) byStatus[item._id] = item.count;
    res.json({
      total: Object.values(byStatus).reduce((sum, count) => sum + count, 0),
      active: byStatus.Applied + byStatus.Screening + byStatus.Interview,
      interviewing: byStatus.Interview,
      offers: byStatus.Offer,
      hired: byStatus.Hired,
      byStatus,
    });
  } catch (error) {
    next(error);
  }
});
