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

### Routing chat through 9Router

If you run a local [9Router](https://localhost:20128) instance (it exposes an OpenAI-compatible API), seed the matching provider/model once:

```powershell
# from server/
$env:NINE_ROUTER_API_KEY="sk-..."
npx tsx scripts/seed-9router.ts
```

Optional: `NINE_ROUTER_BASE_URL` (default `http://localhost:20128/v1`).

Then set these in `.env` and restart the server:

```env
AI_PROVIDER=OPENAI_COMPATIBLE
AI_MODEL=oc/deepseek-v4.1-flash-free
```

The script upserts an `OPENAI_COMPATIBLE` provider named `9Router` with the encrypted API key, and a model row whose `modelId` equals `AI_MODEL`. Any model ID returned by `GET http://localhost:20128/v1/models` can be used — change `AI_MODEL`, re-run the seed script, and restart. Provider API keys never leave the backend.

### Chat history persistence

Every user message and assistant reply is stored in PostgreSQL (`AIConversation` / `AIMessage`), so history survives logout/login and is available on other devices.

- The chat endpoint accepts an optional `clientKey` (the frontend sends the contact's phone number). The backend reuses the conversation for that `userId` + `clientKey`, or creates one on first use.
- `GET /api/v1/conversations/history` returns all persisted conversations with their messages, grouped by `clientKey`; pass `?clientKey=...` to fetch a single conversation.
- The frontend hydrates chat state from this endpoint after authentication and no longer depends on `localStorage` as the source of truth (`localStorage` is used only as a cache and is cleared on login/logout).
- After login the contacts that have persisted chats are restored in the sidebar, the most recent conversation is selected automatically, and the "select some one to chat" modal is skipped when history exists.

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
| POST | /api/v1/ai/chat | user | AI chat (SSE when `stream: true`, uses backend-configured model, `clientKey` binds history) |
| GET | /api/v1/conversations | user | List conversations (paginated) |
| GET | /api/v1/conversations/history | user | Persisted chat history grouped by `clientKey` |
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
