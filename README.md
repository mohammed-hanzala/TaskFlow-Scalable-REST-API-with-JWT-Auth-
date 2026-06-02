# ⚡ TaskFlow — Scalable REST API with JWT Auth & RBAC

A production-ready full-stack application featuring JWT authentication, role-based access control, and full task CRUD — built with **Node.js/Express + PostgreSQL + React**.

---

## 🗂 Project Structure

```
backend_project/
├── backend/
│   ├── scripts/seedAdmin.js     # Seed default admin user
│   ├── src/
│   │   ├── config/              # Database & Swagger config
│   │   ├── controllers/         # Route logic (auth, tasks, admin)
│   │   ├── middleware/          # auth, rbac, validate, errorHandler
│   │   ├── models/              # Sequelize models (User, Task)
│   │   ├── routes/v1/           # Versioned API routes + Swagger JSDoc
│   │   ├── utils/               # logger, response helpers, jwt utils
│   │   ├── validators/          # Joi schemas
│   │   └── app.js               # Express app setup
│   ├── server.js                # Entry point
│   ├── Dockerfile
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/                 # Axios client + API modules
│   │   ├── context/             # AuthContext (JWT storage)
│   │   ├── components/          # Navbar, Layout
│   │   └── pages/               # Login, Register, Dashboard, Admin
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml
├── SCALABILITY.md
└── README.md
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ running locally

### 1. Clone & Setup Backend

```bash
cd backend

# Copy environment file and configure
cp .env.example .env
# Edit .env: set DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET

# Install dependencies
npm install

# Seed the admin user
node scripts/seedAdmin.js

# Start dev server (auto-restarts with nodemon)
npm run dev
```

Backend runs at: `http://localhost:5000`  
Swagger docs at: `http://localhost:5000/api/v1/docs`

### 2. Setup Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: `http://localhost:3000`

---

## 🐳 Docker Deployment (All-in-One)

```bash
# Start Postgres + Backend + Frontend in one command
docker-compose up --build

# Stop everything
docker-compose down

# Stop and remove volumes (wipe DB)
docker-compose down -v
```

After Docker starts, seed the admin:
```bash
docker exec taskapi_backend node scripts/seedAdmin.js
```

| Service  | URL |
|----------|-----|
| Frontend | http://localhost:3000 |
| Backend  | http://localhost:5000 |
| API Docs | http://localhost:5000/api/v1/docs |

---

## 🔑 Default Credentials

| Role  | Email | Password |
|-------|-------|----------|
| Admin | admin@taskflow.dev | Admin123 |
| User  | Register at /register | your choice |

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/auth/register` | ❌ | Register new user |
| POST | `/api/v1/auth/login` | ❌ | Login, get JWT |
| GET  | `/api/v1/auth/me` | ✅ | Get current user |

### Tasks (CRUD)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET    | `/api/v1/tasks` | ✅ | List tasks (users: own; admin: all) |
| POST   | `/api/v1/tasks` | ✅ | Create task |
| GET    | `/api/v1/tasks/:id` | ✅ | Get single task |
| PUT    | `/api/v1/tasks/:id` | ✅ | Update task |
| DELETE | `/api/v1/tasks/:id` | ✅ | Delete task |

**Query params:** `?status=todo&priority=high&page=1&limit=10`

### Admin (Admin role only)
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET    | `/api/v1/admin/stats` | 🛡️ Admin | Platform stats |
| GET    | `/api/v1/admin/users` | 🛡️ Admin | List all users |
| GET    | `/api/v1/admin/users/:id` | 🛡️ Admin | User + their tasks |
| PUT    | `/api/v1/admin/users/:id/role` | 🛡️ Admin | Change user role |
| DELETE | `/api/v1/admin/users/:id` | 🛡️ Admin | Delete user + tasks |

### Health Check
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Server health status |

---

## 🛡️ Security Features

| Feature | Implementation |
|---------|---------------|
| Password Hashing | bcryptjs with salt rounds 12 |
| JWT Auth | RS256, issuer/audience claims, 7d expiry |
| RBAC | Middleware factory `authorize('admin')` |
| Input Validation | Joi schemas, strip unknown fields |
| Rate Limiting | 100 req/15min global; 20 req/15min on auth |
| Security Headers | Helmet.js (CSP, HSTS, XSS protection) |
| CORS | Whitelist-based origin control |
| Payload Limit | 10kb max body size |
| SQL Injection | Sequelize ORM parameterized queries |

---

## 🗄️ Database Schema

```sql
-- Users
CREATE TABLE users (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(255) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,        -- bcrypt hash
  role        ENUM('user','admin') DEFAULT 'user',
  created_at  TIMESTAMP,
  updated_at  TIMESTAMP
);

-- Tasks
CREATE TABLE tasks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title       VARCHAR(200) NOT NULL,
  description TEXT,
  status      ENUM('todo','in-progress','done') DEFAULT 'todo',
  priority    ENUM('low','medium','high') DEFAULT 'medium',
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMP,
  updated_at  TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_tasks_user_id  ON tasks(user_id);
CREATE INDEX idx_tasks_status   ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);
```

---

## 🧱 Environment Variables

```env
# Server
PORT=5000
NODE_ENV=development

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=taskapi_db
DB_USER=postgres
DB_PASSWORD=yourpassword

# JWT
JWT_SECRET=your_super_secret_key_change_this
JWT_EXPIRES_IN=7d

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

---

## 📚 API Documentation

Interactive Swagger UI is available at:
```
http://localhost:5000/api/v1/docs
```

Features:
- Try all endpoints directly in the browser
- Authorize with your JWT token (click 🔒 Authorize)
- Full request/response schemas

---

## 🧪 Quick API Test (curl)

```bash
# Register
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@test.com","password":"Password123"}'

# Login
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"jane@test.com","password":"Password123"}'

# Create Task (replace TOKEN)
curl -X POST http://localhost:5000/api/v1/tasks \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"My first task","priority":"high"}'

# Get all tasks
curl http://localhost:5000/api/v1/tasks \
  -H "Authorization: Bearer TOKEN"
```

---

## 📁 Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js 20 |
| Framework | Express.js 4 |
| Database | PostgreSQL 16 |
| ORM | Sequelize 6 |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Validation | Joi |
| API Docs | Swagger (swagger-jsdoc + swagger-ui-express) |
| Logging | Winston |
| Security | Helmet + express-rate-limit + CORS |
| Frontend | React 18 + Vite + React Router 6 |
| HTTP Client | Axios |
| Containers | Docker + Docker Compose |

---

See [SCALABILITY.md](./SCALABILITY.md) for architecture scaling notes.
