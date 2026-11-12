import { apiClient } from '../api/client';
import type { RegisterInput, LoginInput, AuthResult, User } from '../types/auth.types';

export const authService = {
  // Реєстрація нового користувача
  async register(data: RegisterInput): Promise<AuthResult> {
    const response = await apiClient.post<AuthResult>('/auth/register', data);
    return response.data;
  },

  // Логін існуючого користувача
  async login(data: LoginInput): Promise<AuthResult> {
    const response = await apiClient.post<AuthResult>('/auth/login', data);
    return response.data;
  },

  // Отримання поточного користувача
  async getMe(): Promise<User> {
    const response = await apiClient.get<User>('/auth/me');
    return response.data;
  },

  // Оновлення профілю
  async updateProfile(data: {
    name?: string;
    email?: string;
    avatar_url?: string | null;
  }): Promise<User> {
    const response = await apiClient.patch<User>('/auth/me', data);
    return response.data;
  },

  // Вихід із системи
  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },
};

export default authService;