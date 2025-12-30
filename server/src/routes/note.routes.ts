import express from 'express';
import {
  getNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote,
  getTags,
  getCategories,
} from '../controllers/note.controller.js';
import { fetchUrlContent } from '../controllers/urlFetch.controller.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';

const router = express.Router();

// 所有路由都需要认证
router.use(authMiddleware);

// URL内容抓取
router.post('/fetch-url', fetchUrlContent);

// 笔记CRUD
router.get('/', getNotes);
router.get('/tags', getTags);
router.get('/categories', getCategories);
router.get('/:id', getNoteById);
router.post('/', createNote);
router.put('/:id', updateNote);
router.delete('/:id', deleteNote);

export default router;
