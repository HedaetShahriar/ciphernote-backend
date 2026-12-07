# Ciphernote API

Secure note-taking REST API with JWT auth, role-based access control, MongoDB aggregation, and pagination.

- **Live API:** https://ciphernote-backend.vercel.app
- **Live frontend:** https://ciphernote-frontend.vercel.app
- **Frontend repository:** https://github.com/HedaetShahriar/ciphernote-frontend

## Stack

- Express 5 + TypeScript
- MongoDB 5.2+ + Mongoose 9
- JWT access and refresh tokens
- bcrypt
- Zod
- Helmet, CORS, rate limiting

## Setup

```bash
npm install
cp .env.example .env
```

Generate two JWT secrets:

```bash
openssl rand -base64 48
openssl rand -base64 48
```

Required in `.env`:

| Key | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_ACCESS_SECRET` | 32+ character access-token secret |
| `JWT_REFRESH_SECRET` | 32+ character refresh-token secret |
| `ADMIN_EMAIL` | Admin email for the seed script |
| `ADMIN_PASSWORD` | Admin password for the seed script |

Optional values are documented in `.env.example`.

```bash
npm run seed
npm run dev
```

The API is served at `http://localhost:5000`.

Available scripts: `dev`, `build`, `typecheck`, `seed`, `start`.

## Deploy on Vercel

The API is deployed as a Vercel Function at
**https://ciphernote-backend.vercel.app**.

- Vercel project: `ciphernote-backend`
- Framework: Express, Node.js 24
- Git: connected to `HedaetShahriar/ciphernote-backend`, production branch `main`
- Build: `npm run build`, using the default install command
- No `vercel.json` required

The Express app is exported from `src/app.ts` for Vercel Functions; `src/index.ts`
remains the local server entrypoint. A small `index.js` adapter re-exports the
compiled app so Vercel can use its Express preset without transpiling the
TypeScript source itself. Vercel runs `npm run build` first, so `dist/` is
available to the adapter. MongoDB connections are cached across warm invocations.

Production and Preview environment variables:

- `MONGODB_URI` — Atlas URI including the database name
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` — fresh secrets
- `CLIENT_URL` — https://ciphernote-frontend.vercel.app

Do not add `NODE_ENV=production` as a project environment variable. Vercel sets
production at runtime, and setting it as a build environment variable can make
npm omit build-time devDependencies.

Do not add `ADMIN_*` or `DEMO_USER_PASSWORD` as runtime variables unless you
intend to run the seed script from that environment. Seed locally against the
same MongoDB database instead.

Pushing to `main` triggers a new deployment through the connected Git repository.
You can also deploy from the CLI:

```bash
vercel link --project ciphernote-backend
vercel --prod
```

Set environment variables through the dashboard or `vercel env add`; never commit
the values.

### Vercel considerations

- The function connects lazily on the first request and reuses the connection
  while the instance stays warm.
- Rate limiting is in-memory, so each function instance has its own budget. Use a
  shared store such as Redis before relying on strict limits in production.
- Atlas must allow the Vercel function to connect. Vercel uses dynamic egress IPs;
  configure Atlas network access accordingly, using the narrowest rule available.
- Run `npm run seed` locally against the deployed database once; do not expose the
  demo seed credentials on a public API.
- The frontend's Vercel project uses
  `API_PROXY_TARGET=https://ciphernote-backend.vercel.app` for Production and
  Preview, so the browser stays same-origin and uses the refresh cookie.

## Demo credentials

After `npm run seed` with the default `.env.example` values:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ciphernote.local` | `AdminDemo123!` |
| User | `alice@ciphernote.local` | `UserDemo123!` |

These are intentionally published demo-only credentials for the public sample
app. Change `ADMIN_PASSWORD` and `DEMO_USER_PASSWORD` before deploying with real
data. Bob, Carol, and the community members receive random passwords.

Try them at **https://ciphernote-frontend.vercel.app**. The frontend sign-in panel
includes one-click buttons that fill both credentials.

## Auth

Send the access token as `Authorization: Bearer <token>`.

The refresh token lives in an `httpOnly` cookie scoped to `/api/v1/auth`. It is stored hashed, rotated on refresh, and revoked on logout. Clients should keep the access token in memory and share one in-flight refresh request.

Every authenticated request verifies that the user still exists and that the token version matches the current user record. User deletion, password changes, and role changes therefore revoke outstanding access tokens immediately.

## Roles

- `User`: manage own notes and create posts.
- `Admin`: all user capabilities, manage users (including promoting/demoting members), view all notes, and access the grouped-by-interests view.
- Admins can view other users' notes but cannot modify them.

## API

All routes are under `/api/v1`.

### Auth

| Method | Route | Access |
| --- | --- | --- |
| `POST` | `/auth/register` | Public |
| `POST` | `/auth/login` | Public |
| `POST` | `/auth/refresh` | Public cookie |
| `POST` | `/auth/logout` | Public cookie |
| `GET` | `/auth/me` | Authenticated |

### Users

| Method | Route | Access |
| --- | --- | --- |
| `GET` | `/users` | Admin |
| `POST` | `/users` | Admin |
| `GET` | `/users/:id` | Self or Admin |
| `PATCH` | `/users/:id` | Self or Admin |
| `DELETE` | `/users/:id` | Admin |
| `GET` | `/users/grouped-by-interests` | Admin |
| `GET` | `/users/:id/posts` | Public |

### Notes

| Method | Route | Access |
| --- | --- | --- |
| `POST` | `/notes` | Authenticated |
| `GET` | `/notes` | Own notes; all notes for Admin |
| `GET` | `/notes/:id` | Owner or Admin |
| `PATCH` | `/notes/:id` | Owner |
| `DELETE` | `/notes/:id` | Owner |

### Posts

| Method | Route | Access |
| --- | --- | --- |
| `POST` | `/posts` | Authenticated |
| `GET` | `/posts/:id` | Public |

List endpoints accept `page` and `limit` (`limit` maximum 100). `/users/grouped-by-interests` additionally accepts `usersPage` and `usersLimit` for member pagination (`usersLimit` maximum 100) and an optional `interest` filter. Each returned group includes `users` (the requested member page), `userCount` (the full total), and `usersPagination`. Responses use:

```json
{
  "success": true,
  "message": "...",
  "data": {},
  "pagination": null,
  "errors": null
}
```

## Indexes

Each index is defined with `schema.index()` in its model file before `model()` is compiled. `connectDB()` waits for `Model.init()` so index builds finish before the server starts.

| Collection | Index | Supports |
| --- | --- | --- |
| `users` | `{ email: 1 }` unique | Login |
| `users` | `{ createdAt: -1, _id: -1 }` | Admin user list |
| `users` | `{ interests: 1 }` | Interests aggregation |
| `notes` | `{ user: 1, createdAt: -1, _id: -1 }` | Own notes list |
| `notes` | `{ createdAt: -1, _id: -1 }` | Admin notes list |
| `posts` | `{ author: 1, createdAt: -1, _id: -1 }` | User posts list: initial `$match` and `$sort` |
| `refresh_tokens` | `{ tokenId: 1 }` unique | Refresh-token lookup |
| `refresh_tokens` | `{ expiresAt: 1 }` TTL | Expired-token cleanup |

Reads by `_id` (user profiles, `/auth/me`, individual notes, and individual posts) use MongoDB's built-in `_id` index and are not listed above. The TTL index is for cleanup only. There is intentionally no `user` index on refresh tokens: password changes and user deletion scan that collection to keep the index count minimal.

## Aggregations

- `GET /users/grouped-by-interests` uses one `User.aggregate()` call: an indexed `$match` on `interests` (one interest when `interest` is supplied, otherwise `$gt: ""`), `$unwind` (with a second equality match when filtering to one interest), `$group` with `$topN` sized to the end offset of the requested member page, `$sort`, `$slice` for member pagination, and `$facet` for interest pagination/count. `$topN` requires MongoDB 5.2+.
- `GET /users/:id/posts` uses one `Post.aggregate()` pipeline with `$sort` before `$facet` so the posts index supports the order, then `$lookup` after pagination. The `$lookup` matches `users._id` and therefore uses the built-in `_id` index. A separate `User.exists()` check returns a proper 404 for an unknown user; the posts themselves come from the single aggregation.

## Operational notes

- Passwords are limited to 72 UTF-8 bytes, matching bcrypt's effective limit.
- Users must provide `currentPassword` when changing their own email or password.
- Access tokens carry a `tokenVersion`. User deletion, password changes, and role changes revoke existing access tokens immediately because every authenticated request checks the current user record. Password changes also revoke refresh tokens; role changes keep them so the next refresh receives the new role. This costs one indexed `_id` lookup per authenticated request.
- Clients should deduplicate concurrent refresh requests; rotation invalidates the previous token.
- The admin-count check uses `countDocuments({ role: "Admin" })` without an index. It is a rare write-path check, so no extra index is added.
- Request bodies are capped at 500 KB, enough for note/post content plus the JSON envelope.
- Members within each interest are paginated with `usersPage` / `usersLimit` (maximum 100); `userCount` remains the full total. The interest groups themselves are paginated with `page` / `limit`. This removes the previous 50-member cap.

## Seed

`npm run seed` creates an admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`, three demo users, 12 community members, and sample notes/posts. Alice uses `DEMO_USER_PASSWORD` (default `UserDemo123!`); Bob, Carol, and the community members receive random passwords. The seeded dataset is sized to exercise pagination: admin all-notes, member directory, interest groups, per-interest member pages, and the public journal. Re-running the seed tops up content, resets the published admin/Alice credentials, and returns demo/community members to the `User` role. Use the demo credentials above or create additional users through the admin API.
