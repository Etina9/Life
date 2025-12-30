import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../config/database';

export const getEvents = async (req: AuthRequest, res: Response) => {
  try {
    const events = await prisma.event.findMany({
      where: { userId: req.userId! },
      orderBy: { startTime: 'asc' },
    });
    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const createEvent = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, startTime, endTime, location, reminderTime, color } = req.body;

    const event = await prisma.event.create({
      data: {
        userId: req.userId!,
        title,
        description,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        location,
        reminderTime: reminderTime ? new Date(reminderTime) : null,
        color,
      },
    });

    res.status(201).json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateEvent = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, startTime, endTime, location, reminderTime, color } = req.body;

    const event = await prisma.event.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const updatedEvent = await prisma.event.update({
      where: { id: parseInt(id) },
      data: {
        title,
        description,
        startTime: startTime ? new Date(startTime) : undefined,
        endTime: endTime ? new Date(endTime) : undefined,
        location,
        reminderTime: reminderTime ? new Date(reminderTime) : null,
        color,
      },
    });

    res.json(updatedEvent);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteEvent = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const event = await prisma.event.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    await prisma.event.delete({ where: { id: parseInt(id) } });

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
