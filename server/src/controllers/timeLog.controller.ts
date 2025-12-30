import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../config/database';

export const getTimeLogs = async (req: AuthRequest, res: Response) => {
  try {
    const { date } = req.query;

    let whereClause: any = { userId: req.userId! };

    if (date) {
      const startOfDay = new Date(date as string);
      startOfDay.setHours(0, 0, 0, 0);

      const endOfDay = new Date(date as string);
      endOfDay.setHours(23, 59, 59, 999);

      whereClause.startTime = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const timeLogs = await prisma.timeLog.findMany({
      where: whereClause,
      include: { todo: true },
      orderBy: { startTime: 'desc' },
    });
    res.json(timeLogs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const createTimeLog = async (req: AuthRequest, res: Response) => {
  try {
    const { todoId, title, startTime, endTime, note } = req.body;

    let duration = null;
    if (startTime && endTime) {
      const start = new Date(startTime);
      const end = new Date(endTime);
      duration = Math.floor((end.getTime() - start.getTime()) / 1000);
    }

    const timeLog = await prisma.timeLog.create({
      data: {
        userId: req.userId!,
        todoId,
        title,
        startTime: new Date(startTime),
        endTime: endTime ? new Date(endTime) : null,
        duration,
        note,
      },
    });

    res.status(201).json(timeLog);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const stopTimeLog = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const timeLog = await prisma.timeLog.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!timeLog) {
      return res.status(404).json({ message: 'Time log not found' });
    }

    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - timeLog.startTime.getTime()) / 1000);

    const updatedTimeLog = await prisma.timeLog.update({
      where: { id: parseInt(id) },
      data: {
        endTime,
        duration,
      },
    });

    res.json(updatedTimeLog);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateTimeLog = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, note, tags } = req.body;

    // 验证所有权
    const timeLog = await prisma.timeLog.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!timeLog) {
      return res.status(404).json({ message: 'Time log not found' });
    }

    // 更新记录
    const updatedTimeLog = await prisma.timeLog.update({
      where: { id: parseInt(id) },
      data: {
        ...(title !== undefined && { title }),
        ...(note !== undefined && { note }),
        ...(tags !== undefined && { tags }),
      },
    });

    res.json(updatedTimeLog);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getTimeLogsByRange = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'Start date and end date are required' });
    }

    const timeLogs = await prisma.timeLog.findMany({
      where: {
        userId: req.userId!,
        startTime: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string),
        },
      },
      include: { todo: true },
      orderBy: { startTime: 'desc' },
    });

    res.json(timeLogs);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteTimeLog = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const timeLog = await prisma.timeLog.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!timeLog) {
      return res.status(404).json({ message: 'Time log not found' });
    }

    await prisma.timeLog.delete({ where: { id: parseInt(id) } });

    res.json({ message: 'Time log deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
