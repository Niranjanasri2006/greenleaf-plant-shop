# 🌿 GreenLeaf Plant Shop — Localhost Setup Guide

This guide explains how to run the **GreenLeaf Plant Shop** locally on your machine with both the frontend client and the Express/SQLite backend API.

---

## 🚀 Quick Start

### Start Full Stack (Backend + Frontend)
In your terminal, run:
```bash
npm run dev
```

Open your browser:
- **Frontend Web App:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:5000](http://localhost:5000)
- **Health Check:** [http://localhost:5000/health](http://localhost:5000/health)

---

## 🔑 Pre-Seeded Default Login Credentials

The SQLite database automatically comes pre-seeded with the following accounts for immediate login:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@greenleaf.com` | `123456` |
| **Demo User** | `niranjana2@test.com` | `123456` |

*(You can also register any new account using the Sign Up tab on the site anytime)*.

---

## 🛠️ Available NPM Scripts

From the root directory:

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts **both** backend (`:5000`) and frontend (`:3000`) concurrently. |
| `npm run server` | Starts only the Node.js/Express backend on port `5000`. |
| `npm run server:dev`| Starts the backend in watch mode (auto-restarts on file changes). |
| `npm run client` | Starts only the static frontend server on port `3000`. |
| `npm run install:backend` | Installs backend npm dependencies. |

---

## 🌐 Backend API Endpoints (`http://localhost:5000`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Server status and SQLite database connection health check |
| `POST` | `/register` | Register new user account (name, email, password, dob, address, phone) |
| `POST` | `/login` | User login (email, password) -> returns JWT token & user profile |
| `POST` | `/forgot-password` | Reset password by verifying registered email & phone |
| `POST` | `/api/auth/*` | Aliases for `/register`, `/login`, `/forgot-password` |

---

## 📦 Project Structure

```
backup/
├── package.json              # Root package with concurrently & serve scripts
├── index.html                # Main homepage
├── js/
│   └── script.js             # Client-side app logic
├── css/
│   └── style.css             # Main stylesheet
├── pages/                    # Sub-pages (plants, categories, cart, wishlist, orders, etc.)
├── images/                   # Plant photos & category assets
└── backend/
    ├── .env                  # PORT, DB_PATH, JWT_SECRET
    ├── package.json          # Backend dependencies (Express, better-sqlite3, JWT, bcryptjs, CORS)
    ├── server.js             # Express API server
    ├── db.js                 # SQLite database & User schema/repository
    └── greenleaf.db          # Persistent SQLite database file
```
