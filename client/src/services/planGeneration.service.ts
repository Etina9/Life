import api from './api';
import { PlannedSchedule } from './plannedSchedule.service';

export const planGenerationService = {
  // Generate plans from recurring templates for a specific date
  generatePlansFromTemplates: async (date: string) => {
    const response = await api.post('/plan-generation/from-templates', { date });
    return response.data as {
      message: string;
      count: number;
      schedules: PlannedSchedule[];
    };
  },

  // Generate plans from unscheduled todos for a specific date
  generatePlansFromTodos: async (date: string) => {
    const response = await api.post('/plan-generation/from-todos', { date });
    return response.data as {
      message: string;
      count: number;
      schedules: PlannedSchedule[];
    };
  },

  // Generate complete daily plan (templates + todos)
  generateDailyPlan: async (date: string, clearExisting = false) => {
    const response = await api.post('/plan-generation/daily', { date, clearExisting });
    return response.data as {
      message: string;
      totalCount: number;
      schedules: PlannedSchedule[];
    };
  },

  // Copy planned schedule to actual time log (one-click execution)
  copyPlanToActual: async (id: number) => {
    const response = await api.post(`/plan-generation/${id}/copy-to-actual`);
    return response.data as {
      message: string;
      timeLog: any;
    };
  },
};
