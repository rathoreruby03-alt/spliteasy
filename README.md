# SplitEasy — Week 2 (MERN)

Group expense sharing. Week 1 was a frontend-only React app; Week 2 adds an Express + MongoDB API so people and expenses survive a page refresh.

```
spliteasy/
├── client/   React (Vite) app
└── server/   Express API + Mongoose models
```

## Features
- Add 2–6 people; duplicate names are rejected (case-insensitive).
- Add, edit and delete expenses (description, amount, paid by, date).
- Total spent, equal share, and per-person paid / owed / gets-back balances.
- Everything is saved in MongoDB Atlas.
- Loading state, and an error message with a **Try again** button if the server is down.
- Removing a person also removes their expenses.

## Run it locally

Requirements: Node.js 18.18+ and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

### 1. Server
```bash
cd server
npm install
cp .env.example .env     # then edit .env and paste your MONGO_URI
npm run dev
```
You should see `MongoDB connected` and `API running on http://localhost:5000`.

In Atlas: **Network Access** → allow your IP, **Database Access** → create a user. If your password has special characters, URL-encode them in `MONGO_URI`.

### 2. Client
```bash
cd client
npm install
cp .env.example .env     # optional; defaults to http://localhost:5000/api
npm run dev
```
Open http://localhost:5173.

## API

| Method | Path | Description | Success |
|---|---|---|---|
| GET | `/api/people` | List all people | 200 |
| POST | `/api/people` | Add a person. Body: `{ "name": "Aman" }` | 201 |
| DELETE | `/api/people/:id` | Remove a person and their expenses | 200 |
| GET | `/api/expenses` | List all expenses, newest first | 200 |
| POST | `/api/expenses` | Body: `{ "description": "Dinner", "amount": 900, "paidBy": "Aman" }` | 201 |
| PUT | `/api/expenses/:id` | Edit an expense (any of the three fields) | 200 |
| DELETE | `/api/expenses/:id` | Delete an expense | 200 |

Errors return `{ "error": "message" }` with **400** for bad input (missing description, amount not above 0, unknown person, duplicate name, more than 6 people, invalid JSON) and **404** when an id doesn't exist.

## Test the example from the brief
Add Aman, Riya, Karan, then Aman paid 900 (Dinner) and Riya paid 300 (Snacks). Expect total ₹1,200, share ₹400, Aman +₹500, Riya −₹100, Karan −₹400.

## Deploy
- **Server** (Render / Railway): root `server`, build `npm install`, start `npm start`. Set `MONGO_URI` and `CLIENT_ORIGIN` (your client URL) as environment variables.
- **Client** (Vercel / Netlify): root `client`, build `npm run build`, output `dist`. Set `VITE_API_URL` to `https://<your-server>/api`.

## Security
`.env` is git-ignored. Only `.env.example` files with fake values are committed.
