export interface User {
  id: number;
  email: string;
  name?: string;
  avatarUrl?: string;
}

export interface Todo {
  id: number;
  userId: number;
  title: string;
  description?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  dueDate?: string;
  tags?: any;
  recurrenceType?: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | null;
  recurrenceEnd?: string;
  parentTodoId?: number;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface Event {
  id: number;
  userId: number;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  location?: string;
  reminderTime?: string;
  color?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimeLog {
  id: number;
  userId: number;
  todoId?: number;
  title: string;
  startTime: string;
  endTime?: string;
  duration?: number;
  note?: string;
  createdAt: string;
  todo?: Todo;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}
