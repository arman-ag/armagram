# Armagaram Server

Production-ready backend for the Armagaram AI chat application.

## Stack

- Node.js (LTS) + TypeScript (strict)
- Express
- PostgreSQL + Prisma ORM
- Zod validation
- JWT (access 15m / refresh 30d, refresh rotation, hashed, httpOnly cookie)
- Argon2id password hashing
- OpenAI SDK + Google GenAI SDK adapters (OpenAI / Gemini / OpenAI-compatible)
- SSE streaming
- Pino logging, Helmet, express-rate-limit

## Getting started

### 1. Environment

Copy `.env.example` to `.env` and fill the values:

```bash
cp .env.example .env
```

Required variables:

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` - at least 32 chars each
- `ENCRYPTION_KEY` - 64 hex chars (AES-256-GCM key used to encrypt provider credentials)

Optional provider defaults: `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`.

AI model selection is backend-controlled (no user-facing model selector):

- `AI_PROVIDER` - default provider type used for AI chat: `OPENAI`, `GEMINI`, or `OPENAI_COMPATIBLE` (default `OPENAI_COMPATIBLE`)
- `AI_MODEL` - default model ID used for AI chat (default `gpt-4o`)

The chat endpoint always uses the configured provider/model and ignores any client-supplied model override. Missing provider/model produce a `503 PROVIDER_UNAVAILABLE` error instead of silent fallback.

### 2. Install dependencies

```bash
npm install
npx prisma generate
```

### 3. Run database migrations

```bash
npx prisma migrate dev
```

### 4. Start in development

```bash
npm run dev
```

### 5. Production build

```bash
npm run build
npm start
```

## Docker

```bash
docker compose up --build
```

This starts the API (port 3001) together with PostgreSQL (port 5432).

## API

Base prefix: `/api/v1`

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | /api/v1/health | - | Health check |
| POST | /api/v1/auth/register | - | Register |
| POST | /api/v1/auth/login | - | Login |
| POST | /api/v1/auth/refresh | - | Refresh tokens |
| POST | /api/v1/auth/logout | user | Logout |
| GET | /api/v1/auth/me | user | Current user |
| POST | /api/v1/ai/chat | user | AI chat (SSE when `stream: true`, uses backend-configured model) |
| GET | /api/v1/conversations | user | List conversations (paginated) |
| POST | /api/v1/conversations | user | Create conversation |
| GET | /api/v1/conversations/:id | user | Get conversation |
| PATCH | /api/v1/conversations/:id | user | Update conversation |
| DELETE | /api/v1/conversations/:id | user | Soft delete conversation |
| GET | /api/v1/conversations/:id/messages | user | List messages |
| GET | /api/v1/users/me | user | Current user profile |
| GET | /api/v1/usage/me | user | Current usage summary |
| GET | /api/v1/admin/providers | admin | List providers |
| POST | /api/v1/admin/providers | admin | Create provider |
| PATCH | /api/v1/admin/providers/:id | admin | Update provider |
| POST | /api/v1/admin/providers/:id/test | admin | Connectivity test |
| GET | /api/v1/admin/models | admin | List models |
| POST | /api/v1/admin/models | admin | Create model |
| PATCH | /api/v1/admin/models/:id | admin | Update model |
| GET | /api/v1/admin/users | admin | List users |
| GET | /api/v1/admin/usage | admin | Usage summary |
| PATCH | /api/v1/admin/users/:id/limits | admin | Update user limits |

## AI chat SSE events

When `stream: true` the response is `text/event-stream` with events:

- `message_start`
- `content_delta` (delta content)
- `message_complete`
- `usage`
- `error`

## Testing

```bash
npx vitest run
```
