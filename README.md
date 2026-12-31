# Fixora — Home Services Platform

Fixora is a full-stack home services platform built strictly with **React, HTML5, CSS3, JavaScript, Node.js, Express.js, MongoDB / MongoDB Atlas, JWT & Password Hashing (`bcryptjs`)**, version-controlled with **Git & GitHub**, and configured for **Vercel** deployment.

It combines all three portals — **Customer**, **Service Provider**, and **Admin** (with a live **Admin AI Assistant Chatbot**) — inside one responsive interface featuring a **persistent sidebar** and **Back / Forward (`←` / `→`) navigation buttons**.

---

## Project Architecture

```text
fixora/
├── client/                        # React + HTML5 + CSS3 + JavaScript frontend (Vite)
│   ├── public/images/             # Service & hero images (Hero, Plumbing, Electrical, AC, Painting, Cleaning, Carpentry)
│   └── src/
│       ├── api/client.js          # Fetch API client with JWT Authorization header
│       ├── components/
│       │   ├── AuthForm.jsx       # Login & Signup (no demo accounts)
│       │   └── Layout.jsx         # Persistent sidebar (all portals) + topbar (← / → buttons, notifications, DB status)
│       ├── context/AuthContext.jsx
│       ├── pages/
│       │   ├── HomePage.jsx       # Hero, search, portal hub cards, 6 service categories with images
│       │   ├── ServicesPage.jsx   # Live search/filter + direct booking modal
│       │   ├── CustomerPortal.jsx # Bookings, reviews, complaints, profile
│       │   ├── ProviderPortal.jsx # Services CRUD, weekly availability, booking requests, reviews, profile
│       │   └── AdminPortal.jsx    # Users, provider verification, categories, bookings, reviews, complaints, AI Chatbot
│       └── styles/app.css         # Custom CSS3 design system
├── server/                        # Node.js + Express.js + MongoDB/Mongoose backend
│   ├── config/db.js               # MongoDB / MongoDB Atlas connection
│   ├── middleware/auth.js         # JWT auth & role guards
│   ├── models/                    # User, Category, Service, Booking, Review, Complaint, Notification
│   ├── routes/                    # auth, categories, services, providers, bookings, reviews, complaints, notifications, admin
│   ├── utils/assistant.js         # Admin AI Chatbot (live MongoDB context + optional GEMINI_API_KEY)
│   ├── .env.example               # Environment variables template
│   └── server.js                  # Express entry point
├── package.json
└── vercel.json                    # Vercel deployment config
```

---

## Security & No Demo Accounts

- **No demo accounts or hardcoded passwords** exist anywhere in the project.
- Passwords are hashed with **bcryptjs** (`saltRounds = 12`).
- Sessions are secured using **JSON Web Tokens (JWT)** with role-based access control (`customer`, `provider`, `admin`).
- **First Admin Setup:** When the database has zero admin accounts, the first Admin can register directly from `/admin`. Subsequent Admin registrations require `ADMIN_SETUP_KEY` from `server/.env`.

---

## Setup & Running Locally

### 1. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and set your **MongoDB Atlas** URI (or local MongoDB URI):

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/fixora?retryWrites=true&w=majority
JWT_SECRET=your_strong_secret_here
ADMIN_SETUP_KEY=your_private_admin_key
CLIENT_URL=http://localhost:5173
# Optional: enable generative Gemini replies in Admin AI Assistant
# GEMINI_API_KEY=your_gemini_api_key
```

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
```

### 3. Run Backend & Frontend Live
```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run server

# Terminal 2 — Frontend Live Server (http://localhost:5173)
npm run client
```

### 4. Production Build
```bash
npm run build
npm start
```

---

## Deploying to Vercel

1. Push this repository to GitHub (`https://github.com/raza-ahmad-hassan/fixora`).
2. Import the repository in **Vercel**.
3. Add environment variables (`MONGODB_URI`, `JWT_SECRET`, `ADMIN_SETUP_KEY`, optional `GEMINI_API_KEY`).
4. Deploy — `vercel.json` routes `/api/*` to the Express backend and all other routes to the React frontend.

---

## REST API Overview

| Group | Endpoints |
| --- | --- |
| **Health** | `GET /api/health` |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/auth/admin-exists`, `PUT /api/auth/profile`, `PUT /api/auth/change-password` |
| **Categories** | `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id` |
| **Services** | `GET /api/services`, `GET /api/services/mine`, `GET /api/services/:id`, `POST /api/services`, `PUT /api/services/:id`, `DELETE /api/services/:id` |
| **Providers** | `GET /api/providers`, `GET /api/providers/:id`, `PUT /api/providers/availability` |
| **Bookings** | `POST /api/bookings`, `GET /api/bookings/mine`, `GET /api/bookings/provider`, `GET /api/bookings`, `PATCH /api/bookings/:id/cancel`, `PATCH /api/bookings/:id/status`, `PATCH /api/bookings/:id/admin-status` |
| **Reviews** | `GET /api/reviews`, `POST /api/reviews`, `PATCH /api/reviews/:id/toggle-hide`, `DELETE /api/reviews/:id` |
| **Complaints** | `POST /api/complaints`, `GET /api/complaints/mine`, `GET /api/complaints`, `PATCH /api/complaints/:id` |
| **Notifications** | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| **Admin & AI** | `GET /api/admin/stats`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/status`, `PATCH /api/admin/providers/:id/verification`, `DELETE /api/admin/users/:id`, `POST /api/admin/assistant` |
