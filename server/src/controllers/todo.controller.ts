import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import prisma from '../config/database';

export const getTodos = async (req: AuthRequest, res: Response) => {
  try {
    const todos = await prisma.todo.findMany({
      where: { userId: req.userId! },
      orderBy: { createdAt: 'desc' },
    });
    res.json(todos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const createTodo = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, priority, dueDate, tags, recurrenceType, recurrenceEnd } = req.body;

    const todo = await prisma.todo.create({
      data: {
        userId: req.userId!,
        title,
        description,
        priority,
        dueDate: dueDate ? new Date(dueDate) : null,
        tags,
        recurrenceType: recurrenceType || null,
        recurrenceEnd: recurrenceEnd ? new Date(recurrenceEnd) : null,
      },
    });

    res.status(201).json(todo);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateTodo = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, priority, status, dueDate, tags } = req.body;

    const todo = await prisma.todo.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    const updatedTodo = await prisma.todo.update({
      where: { id: parseInt(id) },
      data: {
        title,
        description,
        priority,
        status,
        dueDate: dueDate ? new Date(dueDate) : null,
        tags,
        completedAt: status === 'COMPLETED' ? new Date() : null,
      },
    });

    // If the todo is marked as completed and has a recurrence type, create the next occurrence
    if (status === 'COMPLETED' && todo.recurrenceType && todo.dueDate) {
      const nextDueDate = calculateNextDueDate(new Date(todo.dueDate), todo.recurrenceType);

      await prisma.todo.create({
        data: {
          userId: req.userId!,
          title: todo.title,
          description: todo.description,
          priority: todo.priority,
          dueDate: nextDueDate,
          tags: todo.tags,
          recurrenceType: todo.recurrenceType,
          recurrenceEnd: todo.recurrenceEnd,
          parentTodoId: todo.id,
          status: 'PENDING',
        },
      });
    }

    res.json(updatedTodo);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Helper function to calculate the next due date based on recurrence type
function calculateNextDueDate(currentDate: Date, recurrenceType: string): Date {
  const nextDate = new Date(currentDate);

  switch (recurrenceType) {
    case 'DAILY':
      nextDate.setDate(nextDate.getDate() + 1);
      break;
    case 'WEEKLY':
      nextDate.setDate(nextDate.getDate() + 7);
      break;
    case 'MONTHLY':
      nextDate.setMonth(nextDate.getMonth() + 1);
      break;
    case 'YEARLY':
      nextDate.setFullYear(nextDate.getFullYear() + 1);
      break;
  }

  return nextDate;
}

export const deleteTodo = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const todo = await prisma.todo.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!todo) {
      return res.status(404).json({ message: 'Todo not found' });
    }

    await prisma.todo.delete({ where: { id: parseInt(id) } });

    res.json({ message: 'Todo deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
