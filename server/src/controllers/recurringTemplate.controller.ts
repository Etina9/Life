import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import prisma from '../config/database.js';

// Get all recurring templates for a user
export const getRecurringTemplates = async (req: AuthRequest, res: Response) => {
  try {
    const { active } = req.query;

    let whereClause: any = { userId: req.userId! };

    if (active !== undefined) {
      whereClause.isActive = active === 'true';
    }

    const templates = await prisma.recurringTemplate.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    });

    res.json(templates);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get a single recurring template
export const getRecurringTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const template = await prisma.recurringTemplate.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!template) {
      return res.status(404).json({ message: 'Recurring template not found' });
    }

    res.json(template);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new recurring template
export const createRecurringTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const {
      title,
      description,
      duration,
      tags,
      color,
      icon,
      recurrenceRule,
      isActive,
      startDate,
      endDate,
    } = req.body;

    if (!title || !duration || !recurrenceRule) {
      return res.status(400).json({ message: 'Title, duration, and recurrence rule are required' });
    }

    // Validate recurrence rule is valid JSON
    try {
      JSON.parse(recurrenceRule);
    } catch (e) {
      return res.status(400).json({ message: 'Invalid recurrence rule format' });
    }

    const template = await prisma.recurringTemplate.create({
      data: {
        userId: req.userId!,
        title,
        description,
        duration,
        tags,
        color,
        icon,
        recurrenceRule,
        isActive: isActive !== undefined ? isActive : true,
        startDate: startDate ? new Date(startDate) : new Date(),
        endDate: endDate ? new Date(endDate) : null,
      },
    });

    res.status(201).json(template);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a recurring template
export const updateRecurringTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      duration,
      tags,
      color,
      icon,
      recurrenceRule,
      isActive,
      startDate,
      endDate,
    } = req.body;

    // Verify ownership
    const template = await prisma.recurringTemplate.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!template) {
      return res.status(404).json({ message: 'Recurring template not found' });
    }

    // Validate recurrence rule if provided
    if (recurrenceRule) {
      try {
        JSON.parse(recurrenceRule);
      } catch (e) {
        return res.status(400).json({ message: 'Invalid recurrence rule format' });
      }
    }

    // Update template
    const updatedTemplate = await prisma.recurringTemplate.update({
      where: { id: parseInt(id) },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(duration !== undefined && { duration }),
        ...(tags !== undefined && { tags }),
        ...(color !== undefined && { color }),
        ...(icon !== undefined && { icon }),
        ...(recurrenceRule !== undefined && { recurrenceRule }),
        ...(isActive !== undefined && { isActive }),
        ...(startDate !== undefined && { startDate: new Date(startDate) }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      },
    });

    res.json(updatedTemplate);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a recurring template
export const deleteRecurringTemplate = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const template = await prisma.recurringTemplate.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!template) {
      return res.status(404).json({ message: 'Recurring template not found' });
    }

    await prisma.recurringTemplate.delete({ where: { id: parseInt(id) } });

    res.json({ message: 'Recurring template deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Toggle active status
export const toggleRecurringTemplateStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const template = await prisma.recurringTemplate.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!template) {
      return res.status(404).json({ message: 'Recurring template not found' });
    }

    const updatedTemplate = await prisma.recurringTemplate.update({
      where: { id: parseInt(id) },
      data: { isActive: !template.isActive },
    });

    res.json(updatedTemplate);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
