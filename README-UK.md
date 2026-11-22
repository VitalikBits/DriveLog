# DriveLog — T-3.4: нагадування про ТО

## Що додається
- `GET /api/vehicles/:id/maintenance` (JWT Bearer через вже наявний `vehiclesRouter.use(requireAuth)`).
- Обчислення інтервалу ТО у 10 000 км.
- Відлік від `initial_mileage` до першого запису, який має `resets_maintenance_interval: true`.
- Після такого запису відлік від найбільшого пробігу серед записів із прапорцем `true` (не від дати створення).
- `404` для чужого/відсутнього авто, `400` для некоректного UUID.
- Тести математичної функції.

## Інструкція
1. Переконайся, що працюєш у гілці `feature/T-3.4-maintenance-reminders` від актуального `main`.
2. Скопіюй `backend/src` і `backend/tests` із цього архіву до однойменних папок у репозиторії.
3. **Увага до `backend/src/routes/vehicles.routes.js`:** у ZIP готова версія, побудована за наданим раніше файлом і з підключеним `serviceRouter` із T-3.3. Якщо у твоєму файлі після того були інші зміни, не перезаписуй його: додай лише ці рядки:
   ```js
   import { maintenanceRouter } from './maintenance.routes.js';
   // після vehiclesRouter.use(requireAuth) і вкладених роутерів:
   vehiclesRouter.use('/:id/maintenance', maintenanceRouter);
   ```
4. У папці `backend` виконай `npm test -- maintenance.test.js`, потім `npm test`, `npm run db:validate`.
5. Запусти `npm run dev` і перевір GET `/api/vehicles/<UUID>/maintenance` через Postman із Bearer Token.

## Приклад відповіді
```json
{
  "current_mileage": 235000,
  "last_maintenance_mileage": 230000,
  "interval_km": 10000,
  "km_until_next_service": 5000,
  "needs_service": false
}
```

`last_maintenance_mileage` дорівнює `null`, якщо немає запису з прапорцем скидання; відлік тоді йде від `initial_mileage`.

### Зауваження щодо контракту
Поля відповіді відповідають схемі `Maintenance` у `openapi.yaml`. Контракт не визначає точно, чи віддавати від'ємний залишок при простроченні, тому обрано `0` і `needs_service: true`. Це варто погодити з Frontend/QA.

## Перед merge
- Перевір Git diff, особливо `vehicles.routes.js`.
- Ніяких міграцій Prisma для цього функціоналу не потрібно.
- ZIP перевірений синтаксично, але не інтеграційно в твоєму повному репозиторії.
