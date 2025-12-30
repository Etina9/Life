import api from './api';

export interface RecurringTemplate {
  id: number;
  userId: number;
  title: string;
  description?: string;
  duration: number; // in minutes
  tags?: string;
  color?: string;
  icon?: string;
  recurrenceRule: string; // JSON string
  isActive: boolean;
  startDate: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurrenceRule {
  frequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
  preferredTime: string; // HH:mm format
  daysOfWeek?: number[]; // 0-6, 0=Sunday
  daysOfMonth?: number[]; // 1-31
}

export interface RecurringTemplateCreate {
  title: string;
  description?: string;
  duration: number;
  tags?: string;
  color?: string;
  icon?: string;
  recurrenceRule: string;
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
}

export interface RecurringTemplateUpdate {
  title?: string;
  description?: string;
  duration?: number;
  tags?: string;
  color?: string;
  icon?: string;
  recurrenceRule?: string;
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
}

export const recurringTemplateService = {
  // Get all recurring templates
  getRecurringTemplates: async (activeOnly?: boolean) => {
    const params = activeOnly !== undefined ? { active: activeOnly } : {};
    const response = await api.get('/recurring-templates', { params });
    return response.data as RecurringTemplate[];
  },

  // Get a single recurring template
  getRecurringTemplate: async (id: number) => {
    const response = await api.get(`/recurring-templates/${id}`);
    return response.data as RecurringTemplate;
  },

  // Create a new recurring template
  createRecurringTemplate: async (data: RecurringTemplateCreate) => {
    const response = await api.post('/recurring-templates', data);
    return response.data as RecurringTemplate;
  },

  // Update a recurring template
  updateRecurringTemplate: async (id: number, data: RecurringTemplateUpdate) => {
    const response = await api.patch(`/recurring-templates/${id}`, data);
    return response.data as RecurringTemplate;
  },

  // Delete a recurring template
  deleteRecurringTemplate: async (id: number) => {
    const response = await api.delete(`/recurring-templates/${id}`);
    return response.data;
  },

  // Toggle active status
  toggleRecurringTemplateStatus: async (id: number) => {
    const response = await api.patch(`/recurring-templates/${id}/toggle`);
    return response.data as RecurringTemplate;
  },
};
