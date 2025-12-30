import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface AuthRequest extends Request {
  userId?: number;
}

// 获取所有笔记
export const getNotes = async (req: AuthRequest, res: Response) => {
  try {
    const { search, category, tag } = req.query;

    let whereClause: any = {
      userId: req.userId!,
    };

    // 如果有分类筛选
    if (category) {
      whereClause.category = category as string;
    }

    // 如果有标签筛选
    if (tag) {
      whereClause.tags = {
        contains: tag as string,
      };
    }

    let notes;

    // 如果有搜索关键词，使用全文搜索
    if (search) {
      const searchTerm = search as string;
      notes = await prisma.note.findMany({
        where: {
          ...whereClause,
          OR: [
            { title: { contains: searchTerm } },
            { content: { contains: searchTerm } },
          ],
        },
        orderBy: { updatedAt: 'desc' },
      });
    } else {
      notes = await prisma.note.findMany({
        where: whereClause,
        orderBy: { updatedAt: 'desc' },
      });
    }

    res.json(notes);
  } catch (error) {
    console.error('Get notes error:', error);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
};

// 获取单个笔记
export const getNoteById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const note = await prisma.note.findFirst({
      where: {
        id: parseInt(id),
        userId: req.userId!,
      },
    });

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json(note);
  } catch (error) {
    console.error('Get note error:', error);
    res.status(500).json({ error: 'Failed to fetch note' });
  }
};

// 创建笔记
export const createNote = async (req: AuthRequest, res: Response) => {
  try {
    const { title, content, tags, category, isFavorite } = req.body;

    const note = await prisma.note.create({
      data: {
        userId: req.userId!,
        title: title || '无标题',
        content: content || '',
        tags: tags || null,
        category: category || null,
        isFavorite: isFavorite || false,
      },
    });

    res.status(201).json(note);
  } catch (error) {
    console.error('Create note error:', error);
    res.status(500).json({ error: 'Failed to create note' });
  }
};

// 更新笔记
export const updateNote = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, content, tags, category, isFavorite } = req.body;

    const note = await prisma.note.findFirst({
      where: {
        id: parseInt(id),
        userId: req.userId!,
      },
    });

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    const updatedNote = await prisma.note.update({
      where: { id: parseInt(id) },
      data: {
        title,
        content,
        tags,
        category,
        isFavorite,
      },
    });

    res.json(updatedNote);
  } catch (error) {
    console.error('Update note error:', error);
    res.status(500).json({ error: 'Failed to update note' });
  }
};

// 删除笔记
export const deleteNote = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const note = await prisma.note.findFirst({
      where: {
        id: parseInt(id),
        userId: req.userId!,
      },
    });

    if (!note) {
      return res.status(404).json({ error: 'Note not found' });
    }

    await prisma.note.delete({
      where: { id: parseInt(id) },
    });

    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    console.error('Delete note error:', error);
    res.status(500).json({ error: 'Failed to delete note' });
  }
};

// 获取所有标签
export const getTags = async (req: AuthRequest, res: Response) => {
  try {
    const notes = await prisma.note.findMany({
      where: { userId: req.userId! },
      select: { tags: true },
    });

    const tagsSet = new Set<string>();
    notes.forEach((note) => {
      if (note.tags) {
        const tagArray = note.tags.split(',').map((tag) => tag.trim());
        tagArray.forEach((tag) => tagsSet.add(tag));
      }
    });

    res.json(Array.from(tagsSet));
  } catch (error) {
    console.error('Get tags error:', error);
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
};

// 获取所有分类
export const getCategories = async (req: AuthRequest, res: Response) => {
  try {
    const notes = await prisma.note.findMany({
      where: {
        userId: req.userId!,
        category: { not: null },
      },
      select: { category: true },
      distinct: ['category'],
    });

    const categories = notes.map((note) => note.category).filter(Boolean);
    res.json(categories);
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
};
