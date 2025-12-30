import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import prisma from '../config/database.js';

// Get planned schedules by date range
export const getPlannedSchedules = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, source, completed } = req.query;

    let whereClause: any = { userId: req.userId! };

    if (startDate && endDate) {
      whereClause.startTime = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string),
      };
    }

    if (source) {
      whereClause.source = source;
    }

    if (completed !== undefined) {
      whereClause.isCompleted = completed === 'true';
    }

    const schedules = await prisma.plannedSchedule.findMany({
      where: whereClause,
      include: {
        recurringTemplate: true,
        todo: true,
        timeLogs: true,
      },
      orderBy: { startTime: 'asc' },
    });

    res.json(schedules);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get a single planned schedule
export const getPlannedSchedule = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const schedule = await prisma.plannedSchedule.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
      include: {
        recurringTemplate: true,
        todo: true,
        timeLogs: true,
      },
    });

    if (!schedule) {
      return res.status(404).json({ message: 'Planned schedule not found' });
    }

    res.json(schedule);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Create a new planned schedule
export const createPlannedSchedule = async (req: AuthRequest, res: Response) => {
  try {
    const {
      recurringTemplateId,
      todoId,
      title,
      description,
      startTime,
      endTime,
      duration,
      tags,
      color,
      source,
    } = req.body;

    if (!title || !startTime || !endTime || !duration || !source) {
      return res.status(400).json({ message: 'Title, startTime, endTime, duration, and source are required' });
    }

    if (!['RECURRING', 'TODO', 'MANUAL'].includes(source)) {
      return res.status(400).json({ message: 'Source must be RECURRING, TODO, or MANUAL' });
    }

    const schedule = await prisma.plannedSchedule.create({
      data: {
        userId: req.userId!,
        recurringTemplateId,
        todoId,
        title,
        description,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        duration,
        tags,
        color,
        source,
      },
      include: {
        recurringTemplate: true,
        todo: true,
      },
    });

    res.status(201).json(schedule);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update a planned schedule
export const updatePlannedSchedule = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      startTime,
      endTime,
      duration,
      tags,
      color,
    } = req.body;

    // Verify ownership
    const schedule = await prisma.plannedSchedule.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!schedule) {
      return res.status(404).json({ message: 'Planned schedule not found' });
    }

    // Update schedule
    const updatedSchedule = await prisma.plannedSchedule.update({
      where: { id: parseInt(id) },
      data: {
        ...(title !== undefined && { title }),
        ...(description !== undefined && { description }),
        ...(startTime !== undefined && { startTime: new Date(startTime) }),
        ...(endTime !== undefined && { endTime: new Date(endTime) }),
        ...(duration !== undefined && { duration }),
        ...(tags !== undefined && { tags }),
        ...(color !== undefined && { color }),
      },
      include: {
        recurringTemplate: true,
        todo: true,
      },
    });

    res.json(updatedSchedule);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete a planned schedule
export const deletePlannedSchedule = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const schedule = await prisma.plannedSchedule.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!schedule) {
      return res.status(404).json({ message: 'Planned schedule not found' });
    }

    await prisma.plannedSchedule.delete({ where: { id: parseInt(id) } });

    res.json({ message: 'Planned schedule deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Mark a planned schedule as completed
export const completePlannedSchedule = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { variance } = req.body;

    const schedule = await prisma.plannedSchedule.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!schedule) {
      return res.status(404).json({ message: 'Planned schedule not found' });
    }

    const updatedSchedule = await prisma.plannedSchedule.update({
      where: { id: parseInt(id) },
      data: {
        isCompleted: true,
        completedAt: new Date(),
        variance: variance !== undefined ? variance : null,
      },
      include: {
        recurringTemplate: true,
        todo: true,
      },
    });

    res.json(updatedSchedule);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Batch delete planned schedules
export const batchDeletePlannedSchedules = async (req: AuthRequest, res: Response) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ message: 'IDs array is required' });
    }

    const result = await prisma.plannedSchedule.deleteMany({
      where: {
        id: { in: ids.map(id => parseInt(id)) },
        userId: req.userId!,
      },
    });

    res.json({ message: `${result.count} planned schedules deleted successfully`, count: result.count });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
