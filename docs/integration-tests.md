# Integration tests — frontend ↔ API

This project runs the **Vite + React** UI (default port **3000**, or the next free port) and the **Next.js App Router** API on **3004**. The dev server proxies **`/api/*`** to `http://localhost:3004` (see `vite.config.ts`), so the browser uses relative URLs like `fetch('/api/toys')` without CORS issues.

Automated tests exercise the **API route handlers** with a **mocked Neon client** (no database required). Separate checks validate the **adapter** that maps API rows to the `Toy` type used by components such as `ToyCard`.

## How to run

```bash
npm install
npm test                 # all Vitest tests
npm run test:integration # only tests/integration/**
npm run test:watch       # watch mode
```

## Architecture under test

| Layer | Role |
|--------|------|
| `src/app/api/**/route.ts` | Next.js `GET` / `POST` handlers; call `sql` from `@/lib/db` |
| `src/lib/db.ts` | Neon serverless `sql.query(text, params)` |
| `src/lib/itemAdapter.ts` | Maps `ApiItemRow` → `Toy` for the UI |

In tests, `@/lib/db` is replaced with a stub whose `query()` returns fixed rows based on SQL substrings (`tests/helpers/sqlMock.ts`).

## Test inventory

### API routes (`tests/integration/api-routes.test.ts`)

| # | Case | Expectation |
|---|------|-------------|
| 1 | `GET /api/toys` | `200`, JSON array; first item includes `id`, `title` |
| 2 | `GET /api/toys?sort=last_used_asc&limit=4` | `200` (sort + limit path does not throw) |
| 3 | `GET /api/toys/tags` | `200`, JSON array of tag names |
| 4 | `GET /api/toys/[id]` | `200`, body includes `title`, `tags`, `domains`, `aacWords` |
| 5 | `GET /api/toys/[id]` unknown id | `404` when mock returns no row |
| 6 | `GET /api/sessions` | `200`, JSON array |
| 7 | `GET /api/insights` | `200`, shape: `totalPlayMinutesThisWeek`, `topToys`, `neverUsedToys`, `aacWordsThisWeek`, `domainBreakdown` |
| 8 | `POST /api/sessions` with `date` | `200`, `{ success: true, sessionId }` |
| 9 | `POST /api/sessions` without `date` | `400` |
| 10 | `POST /api/search/ai` without `OPENAI_API_KEY` | `200`, `{ answer: 'Search unavailable', toyIds: [] }` |

### Frontend contract (`tests/integration/frontend-contract.test.ts`)

| # | Case | Expectation |
|---|------|-------------|
| 1 | `apiItemRowToToy` with `image_url` | `Toy.name`, `image_url`, `image`, `domains` align with row |
| 2 | `apiItemRowToToy` with `image_url: null` | `image` uses `placehold.co` with encoded title |

## Manual end-to-end check (optional)

With a real **`DATABASE_URL`** in `.env.local`:

1. Terminal A: `npm run dev:api` (API on **3004**)
2. Terminal B: `npm run dev` (Vite; use the URL it prints)
3. Open that URL, use Dashboard / Inventory / Journal and confirm lists load.
4. Or call the API directly: `curl -s http://localhost:3004/api/toys | head`

## Maintaining the SQL mock

If you change SQL strings in a route handler, update **`tests/helpers/sqlMock.ts`** so the substring matchers still route to the correct fake rows. Unhandled queries throw with a short preview of the SQL to make failures obvious.

## Related files

- `vitest.config.ts` — Vitest + `@` → `src` alias
- `tests/helpers/sqlMock.ts` — mock `sql.query` router
- `tests/integration/api-routes.test.ts` — route handler tests
- `tests/integration/frontend-contract.test.ts` — adapter tests
