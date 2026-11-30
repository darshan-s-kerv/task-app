# Task Manager App

A hands-on training project for learning JavaScript and TypeScript. The current app uses a Vite client, an Express API, and PostgreSQL.

## Prerequisites

- [Node.js](https://nodejs.org/) 22.12 or later
- [pnpm](https://pnpm.io/installation) 12.23.0
- A running [PostgreSQL](https://www.postgresql.org/) instance

Install dependencies from the repository root:

```powershell
pnpm install
```

## Project Structure

| Path | Purpose |
| --- | --- |
| [`client/`](./client/) | Vite frontend. `src/` contains the UI logic and styles. |
| [`api/`](./api/) | Express API serving `/api/tasks`. `src/` contains routes, services, repositories, and database setup. |
| [`shared/`](./shared/) | TypeScript types and constants used by both the API and client. |
| [`package.json`](./package.json) | Root scripts for development, builds, and startup. |
| [`pnpm-workspace.yaml`](./pnpm-workspace.yaml) | Declares the workspace packages and shared dependency versions. |

## Environment Configuration

From the repository root, copy the templates if you don't already have local `.env` files:

```powershell
Copy-Item .\api\.env.example .\api\.env
Copy-Item .\client\.env.example .\client\.env
```

| File | Variable | Local configuration |
| --- | --- | --- |
| `api/.env` | `DATABASE_URL` | PostgreSQL connection string, e.g. `postgresql://USER:PASSWORD@localhost:5432/task_manager`. Use your own credentials. |
| `api/.env` | `CORS_ORIGIN_URLS` | Comma-separated frontend origins, e.g. `http://localhost:5173,http://localhost:4173` for Vite dev and preview. Use the actual origin if Vite picks a different port. |
| `api/.env` | `PORT` | Optional API port; defaults to `3000`. |
| `client/.env` | `VITE_API_URL` | API base URL, e.g. `http://localhost:3000`. Do not include `/api/tasks` or a trailing slash. |

Create the database named in `DATABASE_URL`, then run [`api/src/db/create-db.sql`](./api/src/db/create-db.sql) against it once to create the `tasks` table. The API checks its database connection at startup.

## Root Commands

Run these from the repository root:

| Command | What it does |
| --- | --- |
| `pnpm dev` | Builds `shared`, then runs the API and client dev servers in parallel. |
| `pnpm dev:api` | Builds `shared`, then runs the API in watch mode. |
| `pnpm dev:client` | Builds `shared`, then runs the Vite dev server. |
| `pnpm build` | Builds all workspace packages, with `shared` before its dependents. |
| `pnpm build:shared` | Builds the shared package only. |
| `pnpm build:api` | Builds the API only. Build `shared` first. |
| `pnpm build:client` | Type-checks and bundles the client only. Build `shared` first. |
| `pnpm start` | Builds the workspace, then runs the compiled API and previews the client build. |
| `pnpm start:api` | Builds `shared` and the API, then runs the compiled API. |
| `pnpm start:client` | Builds `shared` and the client, then previews the client build. |

Open the URL printed by Vite (usually `http://localhost:5173` in development or `http://localhost:4173` in preview). Vite preview is for checking the build locally, not serving production traffic.
