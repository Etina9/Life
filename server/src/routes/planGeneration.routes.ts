import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import {
  generatePlansFromTemplates,
  generatePlansFromTodos,
  generateDailyPlan,
  copyPlanToActual,
} from '../controllers/planGeneration.controller.js';

const router = Router();

router.use(authMiddleware);

router.post('/from-templates', generatePlansFromTemplates);
router.post('/from-todos', generatePlansFromTodos);
router.post('/daily', generateDailyPlan);
router.post('/:id/copy-to-actual', copyPlanToActual);

export default router;
