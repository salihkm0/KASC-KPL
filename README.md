# KPL — Kalarandi Premier League

A full-stack, real-time football tournament management platform for **KPL – Kalarandi Premier League**, built with React, TypeScript, Tailwind CSS, Node.js, Express, MongoDB, Mongoose, and Socket.IO.

## Tech Stack

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS v4, React Router v6, Framer Motion, Lucide React, Socket.IO Client
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, Socket.IO, JWT Auth, Bcrypt, Multer + Cloudinary (with local `/uploads` fallback), PDFKit, ExcelJS, Helmet, Express Rate Limit

## Project Structure

```
KPL/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB & Cloudinary config
│   │   ├── middleware/      # JWT auth, RBAC, rate limiting, upload, error handler
│   │   ├── models/          # Mongoose schemas (User, Team, Player, Match, MatchEvent, etc.)
│   │   ├── routes/          # Public & Admin REST API routes
│   │   ├── seed/            # Demo data seeder (8 teams, 88 players, matches, news, sponsors)
│   │   ├── services/        # Standings, PlayerStats, AuditLog, PDF/Excel Reports
│   │   ├── socket/          # Socket.IO real-time match broadcast
│   │   └── server.js        # Express + Socket.IO entrypoint
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI, Navbar, Footer, Layouts, MatchCard
│   │   ├── context/         # AuthContext
│   │   ├── lib/             # API fetch wrapper & Socket.IO singleton
│   │   ├── pages/
│   │   │   ├── public/      # Home, Teams, Players, Fixtures, Live Match Centre, Results, Standings, Stats, News, Sponsors, Register
│   │   │   └── admin/       # Login, Dashboard, Live Control, Teams, Players, Matches, Results, News, Sponsors, Registrations, Settings, Users, Audit Logs
│   │   └── types/           # TypeScript interfaces
│   ├── .env.example
│   └── package.json
└── README.md
```

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js >= 20
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas URI)

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed   # Seeds 8 teams, 88 players, fixtures, live match, news, sponsors, and admin users
npm run dev    # Starts API & Socket.IO on http://localhost:5001
```

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev    # Starts Vite dev server on http://localhost:5173
```

### Demo Admin Credentials (Seeded)
- **Super Admin:** `admin@kpl.org` / `KplAdmin@2027`
- **Match Official:** `official@kpl.org` / `KplOfficial@2027`

## VPS Production Deployment

1. Build the frontend:
   ```bash
   cd frontend && npm run build
   ```
2. Serve `frontend/dist` via Nginx and reverse-proxy `/api`, `/socket.io`, and `/uploads` to the Node.js backend (`PORT=5001`) managed by `pm2`:
   ```bash
   cd backend && pm2 start src/server.js --name kpl-api
   ```
3. Configure production environment variables in `backend/.env` (strong `JWT_SECRET`, production `MONGODB_URI`, `CLIENT_URL`, and optional `CLOUDINARY_*` credentials).
