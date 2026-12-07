# Donely

Маркетплейс услуг: исполнители размещают свои услуги, заказчики находят подрядчиков.

## Статус

Ранняя стадия — проектируем ключевые экраны и собираем первый интерфейс.

- **Экран заказчика:** поиск услуг в стиле command palette, фильтры по району и цене — [описание](docs/customer-screen.md).
- **Экран исполнителя:** рабочий стол с заказами, деньгами и рейтингом — [описание](docs/performer-screen.md).

## Приложение

Стек: React 18 + TypeScript + Vite + Tailwind CSS + shadcn/ui + framer-motion + lucide-react.

```bash
npm install
npm run dev
```

> Нужен Node.js 18+.

Структура:

- `src/components/ui/` — shadcn-компоненты (`input`, `action-search-bar`, `service-card`, `service-detail`, `service-map`).
- `src/components/service-search.tsx` — экран поиска: инпут с анимированным дропдауном, район, цена, квадратные карточки.
- `src/lib/providers.ts` — данные исполнителей, районы, цены, координаты, форматирование.

Карта — Leaflet + OpenStreetMap, без API-ключей.
- `src/lib/utils.ts` — хелпер `cn`.
- `components.json` — конфиг shadcn/ui.

## Документы

- [Продуктовый бриф](docs/product-brief.md) — что за продукт, роли, модель матчинга, метрики.
- [Экран заказчика](docs/customer-screen.md) — поиск, фильтры, карточки.
- [Экран исполнителя](docs/performer-screen.md) — блоки, приоритеты, вайрфрейм.
- [Личный кабинет](docs/cabinet.md) — роли, блоки, навигация.
- [Функциональные требования](docs/functional-requirements.md) — 4 модуля продукта.
- [Бэклог](docs/backlog.md) — что делаем сейчас / дальше / потом.

## Принципы

1. Один главный сценарий на экран.
2. Деньги, цена и расстояние — крупно и понятно.
3. Mobile-first.
4. Пустые состояния = подсказка, что делать дальше.
5. Минимум деталей, максимум пользы.
