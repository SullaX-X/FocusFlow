# Focus Moon v2.10

Приложение для глубокой работы, управления дисциплинами и осознанного планирования.

## Основные возможности

- **Режим фокуса**: таймер на базе Web Worker с пресетами, режимами (`focus`, перерывы), овертаймом (Flow State), Zen Lock и дыхательным гидом.
- **Атмосферные темы и звук**: 16 тем оформления (включая `Liquid Glass`, `Di Moon`, `Nordic`, `OLED`, `Cyber Pulse`), встроенный Ambient-микшер (процедурный Web Audio API + MP3) и режим максимальной экономии CPU/GPU.
- **Дисциплины и Inbox**: трекер привычек с 7-дневной историей, подзадачи, виртуализированные списки и шифрование заметок (AES-GCM + PBKDF2).
- **Умное планирование (ИИ)**: генерация планов, конспектов и квизов через Google Gemini 2.5 Flash или любой OpenAI-совместимый API (например, OpenRouter).
- **Статистика и достижения**: карта сессий, годовая матрица активности, графики Recharts и 30 достижений.
- **Синхронизация и бэкап**: Firebase Auth + Firestore, Google Sheets Webhook с оффлайн-очередью в IndexedDB, экспорт/импорт JSON и `.xlsx`.

## Технологический стек

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion (`motion/react`), Recharts, `@tanstack/react-virtual`, Lucide React.
- **Backend / Dev-сервер**: Express 4 + Vite middleware (`server/index.ts`).
- **Хранение и синхронизация**: `localStorage`, IndexedDB (`idb-keyval`), Firebase Auth & Firestore, Google Sheets Apps Script.
- **AI**: Google Gemini 2.5 Flash / OpenAI-compatible API.
- **PWA и деплой**: `vite-plugin-pwa`, GitHub Pages (`.github/workflows/deploy.yml`).

## Структура проекта

```text
.
├── .github/workflows/   # CI/CD деплой на GitHub Pages
├── firebase/            # Конфигурация Firebase и правила Firestore
│   ├── firebase-config.json
│   └── firestore.rules
├── public/              # Статические ресурсы (аудио, SVG достижений, manifest.json)
├── server/              # Express-сервер с прокси для /api/ai/*
│   └── index.ts
├── src/                 # Исходный код приложения
│   ├── components/      # UI, фоновые Canvas и фичи (features/)
│   ├── data/            # Данные достижений
│   ├── hooks/           # Пользовательские React-хуки
│   ├── services/        # AudioEngine, ThemeContext, SyncService, AI-клиент, Firebase, Sheets
│   ├── styles/          # Tailwind v4 токены и стили тем
│   ├── utils/           # Шифрование и конфетти
│   ├── workers/         # Web Workers (таймер, NLP-парсер)
│   ├── App.tsx
│   ├── main.tsx
│   └── types.ts
├── .env.example
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Быстрый старт

1. Установите зависимости:
   ```bash
   npm install
   ```
2. (Опционально) Создайте `.env` на основе `.env.example` и укажите `GEMINI_API_KEY` для серверного прокси.
3. Запустите сервер разработки (`http://localhost:3000`):
   ```bash
   npm run dev
   ```

## Команды

```bash
npm run dev      # Запуск Express + Vite dev-сервера
npm run build    # Продакшен-сборка в ./dist
npm run lint     # Проверка типов TypeScript (tsc --noEmit)
npm run preview  # Локальный предпросмотр собранного ./dist
npm run clean    # Удаление ./dist
```
