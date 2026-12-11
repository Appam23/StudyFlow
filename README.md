# StudyFlow

StudyFlow helps students organize assignments, track due dates, and manage progress.

## Features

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

To keep the app available when your computer is off, deploy the frontend and backend to hosted services and use a hosted MongoDB database, such as MongoDB Atlas.

For a Netlify frontend and Render API:

1. Deploy the Node.js app to Render with build command `npm install` and start command `npm start`.
2. Set `MONGO_URI` in the Render service's environment variables.
3. Set Netlify's `VITE_API_URL` to the Render service's public base URL, such as `https://your-service.onrender.com`. Do not include `/api/assignments` or a trailing slash; the frontend appends that path.
4. Redeploy the Netlify site after changing the environment variable.

Do not use the Render dashboard URL as the API URL, and never commit database credentials to the repository.

## Known Issues and Future Improvements

- The app has no user authentication or per-user assignment ownership, so assignments are shared among users of the deployed app.
- Calendar views and assignment reminders or notifications are not implemented.
- Expand end-to-end coverage for additional validation, responsive layout, and error cases.
