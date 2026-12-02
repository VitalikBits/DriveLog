import type { Coordinates } from '../types/places.types';

// Отримання поточного місцеперебування користувача
export function getCurrentLocation(): Promise<Coordinates> {
    return new Promise((resolve, reject) => {
        // Перевірка підтримки геолокації браузером
        if (!navigator.geolocation) {
            reject(
                new Error('Ваш браузер не підтримує геолокацію.')
            );
            return;
        }

        // Перевірка безпечного контексту
        if (!window.isSecureContext) {
            reject(
                new Error('Геолокація доступна лише через HTTPS або localhost.')
            );
            return;
        }

        navigator.geolocation.getCurrentPosition(
            // Успішне отримання координат
            (position) => {
                resolve({
                    lat: position.coords.latitude,
                    lon: position.coords.longitude,
                });
            },

            // Обробка помилок геолокації
            (error) => {
                switch (error.code) {
                    case error.PERMISSION_DENIED:
                        reject(
                            new Error(
                                'Доступ до геолокації заборонено. Перевірте дозволи браузера.'
                            )
                        );
                        break;

                    case error.POSITION_UNAVAILABLE:
                        reject(
                            new Error(
                                'Не вдалося визначити місцеперебування. Перевірте налаштування геолокації пристрою.'
                            )
                        );
                        break;

                    case error.TIMEOUT:
                        reject(
                            new Error(
                                'Не вдалося визначити геолокацію вчасно. Спробуйте ще раз або введіть адресу вручну.'
                            )
                        );
                        break;

                    default:
                        reject(
                            new Error('Виникла помилка геолокації.')
                        );
                }
            },

            // Запит актуальних координат із підвищеною точністю
            {
                enableHighAccuracy: true,
                timeout: 20000,
                maximumAge: 0,
            }
        );
    });
}