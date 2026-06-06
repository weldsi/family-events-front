# Family Events — frontend

React + Vite + TypeScript SPA for the coursework project.

## Scripts

- `npm run dev` — dev server (default `http://localhost:5173`)
- `npm run build` — production build
- `npm run lint` — ESLint
- `npm run format` — Prettier

## Environment

Environment files:

- **`.env`** — committed for this coursework repo with `VITE_API_URL=http://localhost:3000/api/v1` (adjust if your API port differs).
- **`.env.example`** — same template for fresh clones.

## Backend

Start PostgreSQL from repo root (`docker compose up -d`), then run the Nest API from `/backend` (`npm run start:dev`). CORS allows `FRONTEND_URL` from backend `.env`.
