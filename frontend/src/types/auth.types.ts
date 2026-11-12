// Структура користувача
export interface User {
  id: string;
  name: string;
  email: string;
  avatar_url?: string | null;
  created_at: string;
}

// Дані для реєстрації
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

// Дані для логіну
export interface LoginInput {
  email: string;
  password: string;
}

// Токени доступу
export interface Tokens {
  access_token: string;
  token_type: string;
  expires_in: number;
}

// Результат успішного логіну/реєстрації
export interface AuthResult {
  user: User;
  tokens: Tokens;
}