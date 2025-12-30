import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware';
import { getTimeLogs, createTimeLog, stopTimeLog, updateTimeLog, getTimeLogsByRange, deleteTimeLog } from '../controllers/timeLog.controller';

const router = Router();

router.use(authMiddleware);

router.get('/', getTimeLogs);
router.get('/range', getTimeLogsByRange);
router.post('/', createTimeLog);
router.patch('/:id/stop', stopTimeLog);
router.patch('/:id', updateTimeLog);
router.delete('/:id', deleteTimeLog);

export default router;
