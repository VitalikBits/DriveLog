# DriveLog — T-6.2, T-6.5, T-6.6: Maps API

## Склад пакета

- `backend/src/routes/places.routes.js` — захищений GET /api/places;
- `backend/src/controllers/places.controller.js` — перевірка параметрів, відповіді 200 / 400 / 502;
- `backend/src/validators/places.schema.js` — Zod валідація згідно `openapi.yaml`;
- `backend/src/services/places.service.js` — Overpass HTTP client, тайм-аут 23 с, кеш 5 хв;
- `backend/src/utils/places.js` — OSM-теги, нормалізація, Haversine, фільтри;
- `backend/tests/places.test.js` — автономні unit-тести з фейковим HTTP.

## Інтеграція — одна правка в src/app.js

Додайте імпорт:

```js
import { placesRouter } from './routes/places.routes.js';
```

І підключіть перед `app.use(notFound)`:

```js
app.use('/api/places', placesRouter);
```

**Не перезаписуйте `app.js` цілком**: у ваших новіших версіях можуть бути додані інші маршрути.

## Перевірки

```powershell
cd backend
npm test -- places.test.js
npm test
npm run db:validate
npm run dev
```

Postman: Bearer access token і GET:
`http://localhost:3000/api/places?lat=49.84&lon=24.03&radius_km=10&category=SERVICE`

Додаткові перевірки: category=GAS_STATION, CAR_WASH, PARTS_SHOP, `q=Bosch`, невалідні координати (400), відсутній токен (401), недоступний Overpass (502).

## Контракт API

- `lat`, `lon` — обов'язкові; `radius_km` 0.1–50 (за замовчуванням 10), `category` необов'язкова;
- категорії: `SERVICE`, `GAS_STATION`, `CAR_WASH`, `PARTS_SHOP`;
- JSON — масив `{id,name,category,address,latitude,longitude,distance_km,phone,rating}`;
- `rating: null`: у загальнодоступних тегах OSM надійного рейтингу 0–5 немає;
- `q` фільтрує назви **серед завантажених з OSM об'єктів**, а не робить повний веб-пошук;
- `id`: `node/123`, `way/456` або `relation/789`; дані OSM можуть бути неповними.

## Обмеження зовнішнього сервісу

Демонстраційний адаптер використовує публічний Overpass API без ключа. Це спільний сервер, який може повертати 429/502/504 та не гарантує доступність. Використовуйте його помірно, з кешуванням. Для регулярного продакшн-трафіку оберіть постачальника із SLA чи self-hosted інстанс. Дотримуйтеся умов OSM/Overpass і відображайте атрибуцію OpenStreetMap у карті frontend.

Джерела: https://dev.overpass-api.de/overpass-doc/en/preface/commons.html ; https://www.openstreetmap.org/copyright

## Не змінюємо

- існуючі JWT, CORS, refresh cookie, Vehicle/Fuel/Service/PDF маршрути;
- Prisma schema або migrations — для цього модуля вони не потрібні;
- npm-залежності — використовуємо `fetch` у Node.js 20+.

## Примітка T-6.6

API Contract містить `rating`, але OSM не гарантує рейтинги: поки повертаємо `null`. Якщо потрібен **фільтр за рейтингом**, необхідно погодити зовнішнє джерело рейтингів і розширення контракту. Не вводьте `min_rating` у API без узгодження з Frontend/QA.

## Оновлення: API Contract без змін

Поле `opening_hours` не повертаємо: схема `Place` не розширюється.
Поля відповіді: `id`, `name`, `category`, `address`, `latitude`, `longitude`, `distance_km`, `phone`, `rating`.
`rating` залишається `null`, якщо немає даних. Сортування — за `distance_km` зростанням.
