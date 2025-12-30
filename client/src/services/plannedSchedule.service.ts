import api from './api';

export interface PlannedSchedule {
  id: number;
  userId: number;
  recurringTemplateId?: number;
  todoId?: number;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  duration: number; // in minutes
  tags?: string;
  color?: string;
  source: 'RECURRING' | 'TODO' | 'MANUAL';
  isCompleted: boolean;
  completedAt?: string;
  variance?: number; // in minutes
  createdAt: string;
  updatedAt: string;
  recurringTemplate?: any;
  todo?: any;
  timeLogs?: any[];
}

export interface PlannedScheduleCreate {
  recurringTemplateId?: number;
  todoId?: number;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  duration: number;
  tags?: string;
  color?: string;
  source: 'RECURRING' | 'TODO' | 'MANUAL';
}

export interface PlannedScheduleUpdate {
  title?: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  duration?: number;
  tags?: string;
  color?: string;
}

export const plannedScheduleService = {
  // Get planned schedules by date range
  getPlannedSchedules: async (params: {
    startDate?: string;
    endDate?: string;
    source?: 'RECURRING' | 'TODO' | 'MANUAL';
    completed?: boolean;
  }) => {
    const response = await api.get('/planned-schedules', { params });
    return response.data as PlannedSchedule[];
  },

  // Get a single planned schedule
  getPlannedSchedule: async (id: number) => {
    const response = await api.get(`/planned-schedules/${id}`);
    return response.data as PlannedSchedule;
  },

  // Create a new planned schedule
  createPlannedSchedule: async (data: PlannedScheduleCreate) => {
    const response = await api.post('/planned-schedules', data);
    return response.data as PlannedSchedule;
  },

  // Update a planned schedule
  updatePlannedSchedule: async (id: number, data: PlannedScheduleUpdate) => {
    const response = await api.patch(`/planned-schedules/${id}`, data);
    return response.data as PlannedSchedule;
  },

  // Delete a planned schedule
  deletePlannedSchedule: async (id: number) => {
    const response = await api.delete(`/planned-schedules/${id}`);
    return response.data;
  },

  // Mark a planned schedule as completed
  completePlannedSchedule: async (id: number, variance?: number) => {
    const response = await api.patch(`/planned-schedules/${id}/complete`, { variance });
    return response.data as PlannedSchedule;
  },

  // Batch delete planned schedules
  batchDeletePlannedSchedules: async (ids: number[]) => {
    const response = await api.post('/planned-schedules/batch-delete', { ids });
    return response.data;
  },
};
