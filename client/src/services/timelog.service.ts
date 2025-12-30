import api from './api';

export interface TimeLogCreate {
  title: string;
  startTime: string;
  endTime?: string | null;
  duration?: number | null;
  note?: string | null;
  tags?: string;
}

export interface TimeLogUpdate {
  title?: string;
  endTime?: string;
  duration?: number;
  note?: string;
  tags?: string;
}

export const timeLogService = {
  // Get time logs by date
  getTimeLogs: async (date?: string) => {
    const params = date ? { date } : {};
    const response = await api.get('/time-logs', { params });
    return response.data;
  },

  // Create a new time log
  createTimeLog: async (data: TimeLogCreate) => {
    const response = await api.post('/time-logs', data);
    return response.data;
  },

  // Stop a running time log
  stopTimeLog: async (id: number) => {
    const response = await api.patch(`/time-logs/${id}/stop`);
    return response.data;
  },

  // Delete a time log
  deleteTimeLog: async (id: number) => {
    const response = await api.delete(`/time-logs/${id}`);
    return response.data;
  },

  // Update a time log
  updateTimeLog: async (id: number, data: TimeLogUpdate) => {
    const response = await api.patch(`/time-logs/${id}`, data);
    return response.data;
  },

  // Get time logs for a date range
  getTimeLogsByRange: async (startDate: string, endDate: string) => {
    const response = await api.get('/time-logs/range', {
      params: { startDate, endDate },
    });
    return response.data;
  },
};
