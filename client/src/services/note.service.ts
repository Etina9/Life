import api from './api';

export interface Note {
  id: number;
  userId: number;
  title: string;
  content: string;
  tags: string | null;
  category: string | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNoteDto {
  title?: string;
  content?: string;
  tags?: string;
  category?: string;
  isFavorite?: boolean;
}

export interface UpdateNoteDto {
  title?: string;
  content?: string;
  tags?: string;
  category?: string;
  isFavorite?: boolean;
}

export interface UrlContentResponse {
  title: string;
  description: string;
  content: string;
  url: string;
}

export const noteService = {
  // 获取所有笔记
  getNotes: async (params?: {
    search?: string;
    category?: string;
    tag?: string;
  }): Promise<Note[]> => {
    const response = await api.get('/notes', { params });
    return response.data;
  },

  // 获取单个笔记
  getNoteById: async (id: number): Promise<Note> => {
    const response = await api.get(`/notes/${id}`);
    return response.data;
  },

  // 创建笔记
  createNote: async (data: CreateNoteDto): Promise<Note> => {
    const response = await api.post('/notes', data);
    return response.data;
  },

  // 更新笔记
  updateNote: async (id: number, data: UpdateNoteDto): Promise<Note> => {
    const response = await api.put(`/notes/${id}`, data);
    return response.data;
  },

  // 删除笔记
  deleteNote: async (id: number): Promise<void> => {
    await api.delete(`/notes/${id}`);
  },

  // 获取所有标签
  getTags: async (): Promise<string[]> => {
    const response = await api.get('/notes/tags');
    return response.data;
  },

  // 获取所有分类
  getCategories: async (): Promise<string[]> => {
    const response = await api.get('/notes/categories');
    return response.data;
  },

  // 从URL抓取内容
  fetchUrlContent: async (url: string): Promise<UrlContentResponse> => {
    const response = await api.post('/notes/fetch-url', { url });
    return response.data;
  },
};
