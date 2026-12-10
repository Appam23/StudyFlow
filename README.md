# StudyFlow

StudyFlow helps students organize assignments, track due dates, and manage progress.

## Team Members

- Add team member names here: Appam Leisan

## Technologies

- HTML
- CSS
- Vanilla JavaScript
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

Create a `.env` file with your MongoDB connection string:

```env
MONGO_URI=your-mongodb-connection-string
```

Start the Express API (and make sure MongoDB is available):

```bash
npm run dev
```

In a second terminal, start the Svelte development frontend:

```bash
npm run client
```

Open [http://localhost:5173](http://localhost:5173). The Vite development server proxies API calls to Express at `http://localhost:3000`.

## Production build

Build the Svelte client, then start the Express server:

```bash
npm run build
npm start
```

Express serves the built app and assignment API from the same origin. Set `MONGO_URI` and, on a hosting provider, use its assigned `PORT`. To keep the app accessible when your computer is off, deploy the Node.js app and MongoDB to hosted services; the server must stay running somewhere for adding and loading assignments.

### Netlify frontend with a Render API

If the frontend is hosted on Netlify and the API on Render, set the Netlify environment variable `VITE_API_URL` to the Render service's public URL (for example, `https://your-service.onrender.com`, without a trailing slash), then redeploy the Netlify site. Set `MONGO_URI` in the Render service's environment variables. Do not use the Render dashboard URL as the API URL.
