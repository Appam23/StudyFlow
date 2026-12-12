# StudyFlow

StudyFlow helps students organize assignments, track due dates, and manage progress.

Accounts are required to use the assignments API. Passwords are stored as
derived hashes, sessions use random opaque tokens in HttpOnly cookies, and each
assignment is restricted to its owner. New accounts require a valid email and
a password between 12 and 128 bytes. Login and registration requests are
rate-limited, and state-changing requests must have a trusted `Origin`. The
rate limiter is in-memory and intended for a single server instance; use a
shared rate-limit store when deploying multiple instances.

## Features

- Create an account or sign in to access your private assignments.
- Create, view, edit, and delete assignments with a title, course, due date, and status.
- Search assignments by title or course; search is case-insensitive.
- Filter assignments by status.
- View total, not-started, in-progress, and completed assignment counts. Counts include all assignments, regardless of active filters.
- See overdue assignments highlighted in red and assignments due today or within seven days highlighted in amber. Completed assignments are not marked overdue.
- Confirm deletions in a panel displayed on the assignment card.
- View assignment cards in a responsive grid, with up to six columns on wide screens.
- Use a study-desk image background and responsive layout.

## Team Members

- Appam Leisan (individual project)

## Technologies

- HTML
- CSS
- JavaScript
- Node.js
- Express
- MongoDB
- Mongoose
- Svelte
- Vite

## Installation

```bash
npm install
```

## Development

Create a `.env` file in the project root with your MongoDB connection string:

```env
MONGO_URI=your-mongodb-connection-string
```

In the first terminal, start the Express API. Make sure MongoDB is available:

```bash
npm run dev
```

In a second terminal, start the Svelte development frontend:

```bash
npm run client
```

Open [http://localhost:5173](http://localhost:5173). Vite forwards local `/api` requests to Express at `http://localhost:3000`. Both terminals must keep running while using the local development site.

## Production build

Build the Svelte client, then start the Express server, which serves the built client and API:

```bash
npm run build
npm start
```

Set `MONGO_URI` before starting the server. On a hosting provider, the server uses its assigned `PORT`.

## Tests

Run the unit tests with Node's built-in test runner:

```bash
npm test
```

These tests cover assignment search and status filtering, progress summaries, due-date labels, and the assignment API's CRUD and validation behavior. API tests use an in-memory MongoDB instance, so they do not connect to Atlas or alter production data.

Run the browser end-to-end test separately:

```bash
npx playwright install chromium
npm run test:e2e
```

The end-to-end test starts the frontend, API, and an in-memory MongoDB instance, then exercises assignment creation, search, filtering, editing, and deletion in Chromium.

## API

The Express API is mounted at `/api/assignments`:

- `GET /api/assignments` — list assignments.
- `POST /api/assignments` — create an assignment.
- `PUT /api/assignments/:id` — update an assignment.
- `DELETE /api/assignments/:id` — delete an assignment.

### Netlify frontend with a Render API

The `netlify.toml` configuration builds the Svelte client and proxies `/api/*`
requests to the Render API. This keeps browser requests on the Netlify origin,
so the existing session-cookie setup works without cross-site cookies.

For the current deployment:

1. In Netlify, use the repository root as the base directory. The build command
   and publish directory are configured in `netlify.toml`.
2. Remove `VITE_API_URL` from Netlify environment variables, if it is set. The
   client should use relative `/api` URLs so Netlify can proxy them.
3. In Render, set `MONGO_URI` to the production database connection string,
   `NODE_ENV` to `production`, and `CLIENT_ORIGIN` to
   `https://studyflow-cse360.netlify.app`.
4. Set the Render build command to `pnpm install --frozen-lockfile` and start
   command to `pnpm start`; Render provides `PORT`.

If the Render service URL changes, update the `/api/*` proxy target in
`netlify.toml` and redeploy Netlify.

Existing assignments created before account ownership was added remain in the
database but are not returned by the API. Assign them to an account through a
deliberate data migration before making them available; do not make unowned
records visible to every account.

## Known Issues and Future Improvements

- Calendar views and assignment reminders or notifications are not implemented.
- Expand end-to-end coverage for additional validation, responsive layout, and error cases.
