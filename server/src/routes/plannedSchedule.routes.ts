import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import {
  getPlannedSchedules,
  getPlannedSchedule,
  createPlannedSchedule,
  updatePlannedSchedule,
  deletePlannedSchedule,
  completePlannedSchedule,
  batchDeletePlannedSchedules,
} from '../controllers/plannedSchedule.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getPlannedSchedules);
router.get('/:id', getPlannedSchedule);
router.post('/', createPlannedSchedule);
router.patch('/:id', updatePlannedSchedule);
router.delete('/:id', deletePlannedSchedule);
router.patch('/:id/complete', completePlannedSchedule);
router.post('/batch-delete', batchDeletePlannedSchedules);

export default router;
