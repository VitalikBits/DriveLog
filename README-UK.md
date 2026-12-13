<p align="center"><img src="docs/assets/logo.svg" alt="DriveLog" width="360"></p>

<h1 align="center">DriveLog</h1>
<p align="center"><strong>Ваша цифрова сервісна книжка автомобіля</strong></p>
<p align="center">Контролюйте витрати. Плануйте обслуговування. Керуйте автомобілем зручніше.</p>
<p align="center"><a href="README.md">English</a> · <a href="README-UK.md">Українська</a></p>
<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-22-43853D?logo=nodedotjs&logoColor=white">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white">
  <img alt="Prisma" src="https://img.shields.io/badge/Prisma-6-46556A?logo=prisma&logoColor=white">
</p>

## Про проєкт

DriveLog — вебзастосунок для керування власними автомобілями, обліку заправок і зарядок, історії обслуговування та витрат на утримання. Він об’єднує інформацію про автомобілі в одному місці й підтримує бензинові, дизельні, газові, гібридні та електричні автомобілі. Проєкт розробляється командою з трьох учасників у межах дисципліни «Менеджмент проєктів програмного забезпечення».

## Основні можливості

| Модуль | Можливості |
| --- | --- |
| Авторизація | Реєстрація, вхід та оновлення сесії |
| Гараж | Профілі автомобілів, пробіг та вибір авто |
| Заправки та зарядки | Історія записів, витрати, споживання та фільтри за періодом |
| Сервіс та ТО | Історія обслуговування, вартість деталей і робіт, індикатори ТО |
| Аналітика | Підсумки витрат і графіки за автомобілем та періодом |
| PDF-звіти | Експорт звітів про автомобіль та сервісних записів |
| Інтерактивні карти | Геолокація, пошук адрес, найближчі СТО, АЗС та зарядні станції |

> Стан інтеграції: аналітику інтегровано; PDF-експорт та карти проходять фінальне рев’ю і QA.

## Технологічний стек

| Рівень | Технології |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, CSS Modules, Axios, Lucide React |
| Backend | Node.js, Express.js, Prisma ORM, Zod, PDFKit |
| Database | PostgreSQL 16 |
| Авторизація та безпека | JWT, bcryptjs, Helmet, CORS |
| Карти (інтеграція) | Leaflet, React Leaflet, Geoapify |
| Тестування та інструменти | Jest, Supertest, ESLint, Git, GitHub, Docker Compose |
| Дизайн і планування | Figma, Trello, OpenAPI |

## Архітектура системи

```mermaid
flowchart TD
    U["Веббраузер"] --> F["React / TypeScript"]
    F <-->|REST / JSON| B["Node.js / Express"]
    B <-->|Prisma| D[(PostgreSQL)]
    B <-->|Places API| G[Geoapify]
    B --> P[PDFKit]
```

Фронтенд взаємодіє з REST API через Axios. API перевіряє вхідні дані, застосовує бізнес-правила та працює з PostgreSQL через Prisma. Клієнт додає Bearer access token і координує оновлення токена після відповідних помилок 401. Geoapify надає зовнішні дані про місця, доступність і повнота яких залежать від постачальника.

Основні моделі бази даних: `User`, `Vehicle`, `FuelLog`, `ServiceLog`, `RefreshToken`.

## Структура репозиторію

```text
DriveLog/
├── backend/
│   ├── assets/
│   ├── prisma/
│   ├── src/
│   ├── tests/
│   ├── .env.example
│   └── docker-compose.yml
├── frontend/
│   ├── public/
│   └── src/
│       ├── api/
│       ├── assets/
│       ├── components/
│       ├── services/
│       └── types/
├── docs/
│   ├── assets/
│   │   └── logo.svg
│   ├── planning/
│   ├── api-contract.md
│   ├── database-design.md
│   ├── database-erd.md
│   └── openapi.yaml
├── README.md
└── README-UK.md
```

## Встановлення та запуск

Вимоги: Node.js 22.12+ (або сумісна новіша LTS-версія), npm, Git, Docker Desktop із Compose або локальний PostgreSQL 16. Перед клонуванням отримайте доступ до репозиторію.

```bash
git clone https://github.com/VitalikBits/DriveLog.git
cd DriveLog
cd backend
npm ci
```

Створіть файл середовища бекенду зі зразка (PowerShell):

```powershell
Copy-Item .env.example .env
```

У macOS/Linux використайте `cp .env.example .env`. Налаштуйте `DATABASE_URL`, `FRONTEND_ORIGIN`, `JWT_ACCESS_SECRET` та `REFRESH_TOKEN_SECRET`. Замініть демонстраційні секрети на різні надійні випадкові значення. Для Maps API налаштуйте `GEOAPIFY_API_KEY` на бекенді. Не комітьте файли `.env`.

```bash
docker compose up -d db
npm run db:generate
npm run db:deploy
npm run dev
```

Docker Compose запускає лише PostgreSQL. Команда міграцій передбачає наявність закомічених міграцій. Перевірте локальний API за адресами `http://localhost:3000/api/health` та `http://localhost:3000/api/ready`.

У другому терміналі, з кореня репозиторію:

```bash
cd frontend
npm ci
```

Створіть `frontend/.env` із таким значенням для локальної розробки:

```dotenv
VITE_API_URL=http://localhost:3000/api
```

```bash
npm run dev
```

Відкрийте `http://localhost:5173`. Якщо порт зміниться, задайте фактичний origin фронтенду в `FRONTEND_ORIGIN` бекенду. Наявний Vite proxy спрямований на Render; явно задана локальна адреса API вище обирає локальний бекенд.

## Тестування та забезпечення якості

```bash
# backend/
npm test
npm run db:validate

# frontend/ (separate terminal)
npm run lint
npm run build
```

Команда використовує тест-кейси, звіти про дефекти, перевірки розробників та регресійне тестування. Для тестування бекенду передбачено Jest і Supertest. Остаточні результати тестування та готовність релізу потребують підтвердження QA.

## Управління проєктом

Розробку організовано у три двотижневі спринти з використанням дошки задач, PERT-оцінок, pull requests та ретроспектив.

| Спринт | Основний напрям | Задачі | Планові людино-години |
| --- | --- | ---: | ---: |
| 1 | Основа, авторизація, гараж і початковий модуль заправок | 20 | 147.7 |
| 2 | Історія заправок, ТО, аналітика та PDF | 24 | 148.4 |
| 3 | Карти, інтеграція, тестування та підготовка релізу | 15 | 139.2 |
| **Разом** | | **59** | **435.3** |

Це оцінки плану спринтів, а не виміряні фактичні години. Систематичний облік фактичних трудовитрат не вівся; їх оцінювання здійснюватиметься окремо.

## Документація

- [Контракт API](docs/api-contract.md)
- [Специфікація OpenAPI](docs/openapi.yaml)
- [Проєктування бази даних](docs/database-design.md)
- [ER-діаграма](docs/database-erd.md)

### Планування проєкту

- [Технічне завдання (PDF)](docs/planning/technical-specification.pdf)
- [Історії користувачів і задачі (PDF)](docs/planning/user-stories-and-tasks.pdf)
- [Планування спринтів (PDF)](docs/planning/sprint-planning.pdf)
- [Ретроспектива спринту 1 (PDF)](docs/planning/sprint-1-retrospective.pdf)
- [Ретроспектива спринту 2 (PDF)](docs/planning/sprint-2-retrospective.pdf)
- [Ретроспектива спринту 3 (PDF)](docs/planning/sprint-3-retrospective.pdf)

Матеріали QA буде додано після завершення перевірок.

## Процес розробки

Створення гілки задачі → реалізація та перевірка → коміт і push → pull request → рев’ю та QA → злиття погоджених змін у main.

## Команда

| Роль | Відповідальність |
| --- | --- |
| Team Lead / UX/UI / Frontend | Планування, координація, дизайн, клієнтська розробка та інтеграція |
| Backend / DevOps | REST API, база даних, серверна логіка та інфраструктура розгортання |
| QA Engineer | Планування тестування, тест-кейси, звіти про дефекти та регресійні перевірки |

## Розгортання та демонстрація

Попереднє розгортання використовувало Render. Через завершення безкоштовного періоду бази даних команда готує перенесення інфраструктури. Актуальні адреси буде додано після перевірки нового розгортання. Скриншоти та GIF-демонстрацію буде додано після фінальної інтеграції.

---
<p align="center">DriveLog · Менеджмент проєктів програмного забезпечення</p>
