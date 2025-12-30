import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import {
  getRecurringTemplates,
  getRecurringTemplate,
  createRecurringTemplate,
  updateRecurringTemplate,
  deleteRecurringTemplate,
  toggleRecurringTemplateStatus,
} from '../controllers/recurringTemplate.controller.js';

const router = Router();

router.use(authMiddleware);

router.get('/', getRecurringTemplates);
router.get('/:id', getRecurringTemplate);
router.post('/', createRecurringTemplate);
router.patch('/:id', updateRecurringTemplate);
router.delete('/:id', deleteRecurringTemplate);
router.patch('/:id/toggle', toggleRecurringTemplateStatus);

export default router;
