import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware.js';
import prisma from '../config/database.js';

// Helper function to check if a date matches a recurrence rule
const matchesRecurrenceRule = (date: Date, ruleJson: string): boolean => {
  try {
    const rule = JSON.parse(ruleJson);
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, etc.
    const dayOfMonth = date.getDate();

    switch (rule.frequency) {
      case 'DAILY':
        return true;

      case 'WEEKLY':
        if (!rule.daysOfWeek || !Array.isArray(rule.daysOfWeek)) return false;
        return rule.daysOfWeek.includes(dayOfWeek);

      case 'MONTHLY':
        if (!rule.daysOfMonth || !Array.isArray(rule.daysOfMonth)) return false;
        return rule.daysOfMonth.includes(dayOfMonth);

      case 'CUSTOM':
        if (rule.daysOfWeek && Array.isArray(rule.daysOfWeek)) {
          return rule.daysOfWeek.includes(dayOfWeek);
        }
        return false;

      default:
        return false;
    }
  } catch (error) {
    console.error('Error parsing recurrence rule:', error);
    return false;
  }
};

// Helper function to create time slot for a schedule item
const createTimeSlot = (date: Date, timeString: string, duration: number) => {
  const [hours, minutes] = timeString.split(':').map(Number);
  const startTime = new Date(date);
  startTime.setHours(hours, minutes, 0, 0);

  const endTime = new Date(startTime);
  endTime.setMinutes(endTime.getMinutes() + duration);

  return { startTime, endTime };
};

// Helper function to find available time slots
const findAvailableTimeSlot = (
  date: Date,
  duration: number,
  existingSchedules: Array<{ startTime: Date; endTime: Date }>,
  workStart = '09:30',
  workEnd = '18:00'
): { startTime: Date; endTime: Date } | null => {
  const [startHour, startMinute] = workStart.split(':').map(Number);
  const [endHour, endMinute] = workEnd.split(':').map(Number);

  const workStartTime = new Date(date);
  workStartTime.setHours(startHour, startMinute, 0, 0);

  const workEndTime = new Date(date);
  workEndTime.setHours(endHour, endMinute, 0, 0);

  // Sort existing schedules by start time
  const sortedSchedules = [...existingSchedules].sort(
    (a, b) => a.startTime.getTime() - b.startTime.getTime()
  );

  // Try to find a slot starting from work start time
  let currentTime = new Date(workStartTime);

  for (const schedule of sortedSchedules) {
    const proposedEndTime = new Date(currentTime);
    proposedEndTime.setMinutes(proposedEndTime.getMinutes() + duration);

    // Check if we can fit the task before this schedule
    if (proposedEndTime <= schedule.startTime) {
      return { startTime: new Date(currentTime), endTime: proposedEndTime };
    }

    // Move current time to after this schedule
    currentTime = new Date(schedule.endTime);
  }

  // Try to fit at the end
  const proposedEndTime = new Date(currentTime);
  proposedEndTime.setMinutes(proposedEndTime.getMinutes() + duration);

  if (proposedEndTime <= workEndTime) {
    return { startTime: new Date(currentTime), endTime: proposedEndTime };
  }

  return null; // No available slot found
};

// Generate plans from recurring templates for a specific date
export const generatePlansFromTemplates = async (req: AuthRequest, res: Response) => {
  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ message: 'Date is required' });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    // Get all active recurring templates for the user
    const templates = await prisma.recurringTemplate.findMany({
      where: {
        userId: req.userId!,
        isActive: true,
        OR: [
          { endDate: null },
          { endDate: { gte: targetDate } },
        ],
      },
    });

    // Filter templates that match the target date
    const matchingTemplates = templates.filter((template: any) => {
      const startDate = new Date(template.startDate);
      startDate.setHours(0, 0, 0, 0);

      if (targetDate < startDate) return false;

      return matchesRecurrenceRule(targetDate, template.recurrenceRule);
    });

    // Create planned schedules from matching templates
    const createdSchedules = [];

    for (const template of matchingTemplates) {
      const rule = JSON.parse(template.recurrenceRule);
      const timeSlot = createTimeSlot(targetDate, rule.preferredTime || '09:00', template.duration);

      const schedule = await prisma.plannedSchedule.create({
        data: {
          userId: req.userId!,
          recurringTemplateId: template.id,
          title: template.title,
          description: template.description,
          startTime: timeSlot.startTime,
          endTime: timeSlot.endTime,
          duration: template.duration,
          tags: template.tags,
          color: template.color,
          source: 'RECURRING',
        },
        include: {
          recurringTemplate: true,
        },
      });

      createdSchedules.push(schedule);
    }

    res.status(201).json({
      message: `Generated ${createdSchedules.length} plans from recurring templates`,
      count: createdSchedules.length,
      schedules: createdSchedules,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Generate plans from unscheduled todos using smart scheduling
export const generatePlansFromTodos = async (req: AuthRequest, res: Response) => {
  try {
    const { date } = req.body;

    if (!date) {
      return res.status(400).json({ message: 'Date is required' });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Get existing planned schedules for the day
    const existingSchedules = await prisma.plannedSchedule.findMany({
      where: {
        userId: req.userId!,
        startTime: {
          gte: targetDate,
          lte: endOfDay,
        },
      },
      select: {
        startTime: true,
        endTime: true,
      },
    });

    // Get unscheduled todos (either not scheduled or scheduled for today)
    const todos = await prisma.todo.findMany({
      where: {
        userId: req.userId!,
        status: { not: 'COMPLETED' },
        OR: [
          { isScheduled: false },
          {
            AND: [
              { scheduledFor: { gte: targetDate } },
              { scheduledFor: { lte: endOfDay } },
            ],
          },
        ],
      },
      orderBy: [
        { priority: 'desc' },
        { dueDate: 'asc' },
      ],
    });

    const createdSchedules = [];

    for (const todo of todos) {
      // Use estimated duration or default to 30 minutes
      const duration = todo.estimatedDuration || 30;

      // Find available time slot
      const timeSlot = findAvailableTimeSlot(
        targetDate,
        duration,
        [...existingSchedules, ...createdSchedules]
      );

      if (!timeSlot) {
        console.log(`No available slot for todo: ${todo.title}`);
        continue; // Skip if no slot available
      }

      const schedule = await prisma.plannedSchedule.create({
        data: {
          userId: req.userId!,
          todoId: todo.id,
          title: todo.title,
          description: todo.description,
          startTime: timeSlot.startTime,
          endTime: timeSlot.endTime,
          duration,
          tags: todo.tags,
          source: 'TODO',
        },
        include: {
          todo: true,
        },
      });

      createdSchedules.push(schedule);

      // Mark todo as scheduled
      await prisma.todo.update({
        where: { id: todo.id },
        data: {
          isScheduled: true,
          scheduledFor: timeSlot.startTime,
        },
      });
    }

    res.status(201).json({
      message: `Generated ${createdSchedules.length} plans from todos`,
      count: createdSchedules.length,
      schedules: createdSchedules,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Generate complete daily plan (templates + todos)
export const generateDailyPlan = async (req: AuthRequest, res: Response) => {
  try {
    const { date, clearExisting } = req.body;

    if (!date) {
      return res.status(400).json({ message: 'Date is required' });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Clear existing planned schedules if requested
    if (clearExisting) {
      await prisma.plannedSchedule.deleteMany({
        where: {
          userId: req.userId!,
          startTime: {
            gte: targetDate,
            lte: endOfDay,
          },
          source: { in: ['RECURRING', 'TODO'] }, // Don't delete manual entries
        },
      });
    }

    // Generate from templates first
    const templatesResult = await generatePlansFromTemplates(
      { ...req, body: { date } } as AuthRequest,
      { json: () => {}, status: () => ({ json: () => {} }) } as any
    );

    // Then fill remaining time with todos
    const todosResult = await generatePlansFromTodos(
      { ...req, body: { date } } as AuthRequest,
      { json: () => {}, status: () => ({ json: () => {} }) } as any
    );

    // Get all generated schedules
    const allSchedules = await prisma.plannedSchedule.findMany({
      where: {
        userId: req.userId!,
        startTime: {
          gte: targetDate,
          lte: endOfDay,
        },
      },
      include: {
        recurringTemplate: true,
        todo: true,
      },
      orderBy: { startTime: 'asc' },
    });

    res.status(201).json({
      message: 'Daily plan generated successfully',
      totalCount: allSchedules.length,
      schedules: allSchedules,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Copy planned schedule to actual time log (one-click execution)
export const copyPlanToActual = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const schedule = await prisma.plannedSchedule.findFirst({
      where: { id: parseInt(id), userId: req.userId! },
    });

    if (!schedule) {
      return res.status(404).json({ message: 'Planned schedule not found' });
    }

    // Create time log from planned schedule
    const timeLog = await prisma.timeLog.create({
      data: {
        userId: req.userId!,
        todoId: schedule.todoId,
        plannedScheduleId: schedule.id,
        title: schedule.title,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        duration: schedule.duration * 60, // Convert minutes to seconds
        note: schedule.description,
        tags: schedule.tags,
      },
    });

    // Mark planned schedule as completed with zero variance
    await prisma.plannedSchedule.update({
      where: { id: schedule.id },
      data: {
        isCompleted: true,
        completedAt: new Date(),
        variance: 0,
      },
    });

    res.status(201).json({
      message: 'Plan copied to actual successfully',
      timeLog,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};
