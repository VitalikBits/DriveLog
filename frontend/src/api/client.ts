
import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';

// Основний клієнт для запитів до бекенду
export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
    headers: {
        'Content-Type': 'application/json',
    },
    withCredentials: true,
});

// Окремий клієнт для оновлення токена
const refreshClient = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
    withCredentials: true,
});

// Додаємо access token до кожного запиту
apiClient.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('access_token');

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Тип запиту, який можна повторити один раз
interface RetryConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

// Спільний запит оновлення токена
let refreshPromise: Promise<string> | null = null;

// Обробляємо відповіді сервера
apiClient.interceptors.response.use(
    (response) => response,

    async (error: AxiosError) => {
        const originalRequest = error.config as RetryConfig | undefined;

        // Якщо помилка не 401 або запит уже повторювався
        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry
        ) {
            return Promise.reject(error);
        }

        // Не намагаємося оновлювати токен для запитів авторизації
        if (
            originalRequest.url?.includes('/auth/login') ||
            originalRequest.url?.includes('/auth/register') ||
            originalRequest.url?.includes('/auth/logout') ||
            originalRequest.url?.includes('/auth/refresh')
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            // Якщо оновлення вже виконується, чекаємо на нього
            if (!refreshPromise) {
                refreshPromise = refreshClient
                    .post<{ access_token: string }>('/auth/refresh')
                    .then((response) => {
                        const newToken = response.data.access_token;

                        localStorage.setItem('access_token', newToken);

                        return newToken;
                    })
                    .finally(() => {
                        refreshPromise = null;
                    });
            }

            const newToken = await refreshPromise;

            // Повторюємо початковий запит із новим токеном
            originalRequest.headers.Authorization = `Bearer ${newToken}`;

            return apiClient(originalRequest);

        } catch (refreshError) {
            // Перевіряємо, чи сервер підтвердив недійсну refresh-сесію
            if (
                axios.isAxiosError(refreshError) &&
                refreshError.response?.status === 401
            ) {
                // Видаляємо недійсний access token
                localStorage.removeItem('access_token');

                // Повідомляємо App.tsx про завершення сесії
                window.dispatchEvent(new Event('auth:session-expired'));
            }

            // Інші помилки (наприклад, відсутність інтернету)
            // не завершують сесію автоматично
            return Promise.reject(refreshError);
        }

    }
);
