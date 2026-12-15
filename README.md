# DevFlow

Personal developer project and task management app (`Project -> Phase -> Task`).

## Structure
- `frontend/` - Next.js + TypeScript + Tailwind + shadcn/ui (npm)
- `backend/` - Spring Boot (Java 21, Maven, Spring Security, JPA, Flyway)
- `docs/` - local planning docs (gitignored)

## Prerequisites
- Node.js + npm
- Java 21
- Neon PostgreSQL database

## Environment
Copy values from `.env.example` into your local environment (never commit secrets).

Key vars:
- `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`
- `APP_FRONTEND_URL` (backend CORS)
- `NEXT_PUBLIC_API_URL` (frontend API base URL)

## Run backend
```bash
cd backend
.\mvnw.cmd spring-boot:run
```
Health: `http://localhost:8080/api/health`

## Run frontend
```bash
cd frontend
npm install
npm run dev
```
App: `http://localhost:3000`

## Notes
- Authentication uses secure cookie-based sessions with CSRF protection; cookie settings are configurable through environment variables.
- Flyway manages the database schema (`backend/src/main/resources/db/migration`).
- The frontend supports cached reads and queued offline mutations, with `/api/*` excluded from service-worker caching.
