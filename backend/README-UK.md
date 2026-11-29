# DriveLog — T-5.2, T-5.3, T-5.4 — PDF reports

## Відповідність контракту
`GET /api/vehicles/:id/report?from=YYYY-MM-DD&to=YYYY-MM-DD`, `200` + `Content-Type: application/pdf` + `Content-Disposition: attachment; filename="drivelog-report.pdf"`. JSON `400` для некоректного ID або дат, `401` без JWT через наявний `requireAuth`, `404` для чужого/відсутнього авто. Фільтрація витрат і історії включає межі періоду. Числа для аналітики беруться з існуючого T-4.2, зокрема нового правила одометра **лише за вибраний період**.

## Встановлення
1. У гілці `feature/T-5-pdf-reports` скопіюй **лише нові файли** з `backend/src` та `backend/tests` до своїх папок.
2. У папці `backend` виконай `npm install pdfkit` (це оновить `package.json` і `package-lock.json`). `pdfkit` — production dependency, потрібна також на Render.
3. Завантаж відкрито ліцензований **Noto Sans Regular TTF** із офіційного джерела (наприклад Google Fonts), розмісти власноруч у `backend/assets/fonts/NotoSans-Regular.ttf`. Шрифт **не входить в архів**. Важливо: потрібен саме `.ttf` з кирилицею, не `.woff`/`.woff2`. Додай файл до репозиторію, якщо його ліцензія дозволяє розповсюдження, або забезпеч файл іншим дозволеним способом під час деплою. Інакше PDF на Render не створиться.
4. Якщо хочеш інший шлях, встанови змінну середовища `PDF_FONT_PATH` (абсолютний шлях або відносно робочої директорії) до Unicode TTF.
5. В `backend/src/routes/vehicles.routes.js` **НЕ ПЕРЕЗАПИСУЙ** файл, а додай імпорт:
   ```js
   import { reportRouter } from './report.routes.js';
   ```
   та після `vehiclesRouter.use(requireAuth);` додай:
   ```js
   vehiclesRouter.use('/:id/report', reportRouter);
   ```
6. Тести: `npm test -- report.test.js`, `npm test`, `npm run db:validate`. Для повної перевірки в Postman запусти backend і зроби GET `/api/vehicles/{id}/report?from=2026-10-01&to=2026-10-31` з Bearer Token; у Postman вибери **Send and Download**, перевір, що PDF відкривається з кирилицею.

## Обережно
- Ні Prisma schema, ні міграції не змінюємо.
- Для тестів використовуй тестовий автомобіль, а не приватні дані інших користувачів.
- Перед злиттям перевір 400 (погані дати), 401 (немає токена), 404 (чуже авто), 200 (PDF), порожню історію, великий звіт на кілька сторінок.
- PDFKit генерує потоковий PDF. Якщо на сервері не розміщений шрифт, endpoint віддасть 500 — це навмисно, щоб український текст не відображався зіпсованим.
- Після мерджу `main` Render автоматично розгортає Backend, тому не мерджи до локальної перевірки PDF.
