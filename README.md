# AI Task Processing Platform — Application Repository

A MERN-stack platform where authenticated users create text-processing AI tasks
that are executed asynchronously by a Python worker via a Redis queue.

## Tech Stack
- Frontend: React (Vite)
- Backend: Node.js + Express
- Worker: Python
- Database: MongoDB
- Queue: Redis
- Auth: JWT + bcrypt

## Run Locally (Only Docker required — no local Node/Python/Mongo install needed)

### Prerequisites
- Docker Desktop installed (Windows/Mac) or Docker Engine (Linux)

### Steps
```bash
git clone <this-repo-url>
cd app-repo
docker compose up --build
```

That's it — Docker will build and start:
- MongoDB → localhost:27017
- Redis → localhost:6379
- Backend API → http://localhost:5000
- Frontend → http://localhost:3000

Open **http://localhost:3000** in your browser, register a user, and create a task.

### Stop everything
```bash
docker compose down
```

### Scale the worker (test async processing under load)
```bash
docker compose up --build --scale worker=3
```

## API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login, returns JWT |
| POST | /api/tasks | Create + enqueue a task (auth required) |
| GET  | /api/tasks | List my tasks (auth required) |
| GET  | /api/tasks/:id | Get single task status/result/logs |

## Environment Variables
See `.env.example` in `backend/` and `worker/`.

## Project Structure
```
app-repo/
├── frontend/     # React app
├── backend/      # Express API
├── worker/       # Python background worker
├── docker-compose.yml
└── .github/workflows/ci-cd.yml
```

## Kubernetes / GitOps Deployment
See the separate **Infrastructure Repository** for Kubernetes manifests and ArgoCD configuration.
