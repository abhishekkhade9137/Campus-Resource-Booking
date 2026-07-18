# Campus Resource Booking Platform

> A reliable, conflict-safe backend REST API for booking campus resources — study rooms, labs, and equipment — with double-booking prevention enforced at the database level.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js)
![Express](https://img.shields.io/badge/Express-4.x-000000?style=flat-square&logo=express)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14-336791?style=flat-square&logo=postgresql)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?style=flat-square&logo=docker)

---

## Overview

Managing shared campus resources manually leads to scheduling conflicts, overlapping reservations, and administrative overhead. This API provides a clean, programmatic interface for students and staff to reserve resources, with PostgreSQL's `UNIQUE` constraint guaranteeing atomicity — no two bookings can ever occupy the same resource at the same time, even under concurrent requests.

---

## Architecture

```
┌─────────────────────────────────────┐
│      Client (Student / Admin)       │
│   POST /api/book { resource_id,     │
│   student_id, start_time, end_time }│
└────────────────┬────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────┐
│       Express.js API (:3000)        │
│  - Body parsing                     │
│  - Input extraction                 │
│  - Error classification             │
└────────────────┬────────────────────┘
                 │ Parameterized query
                 ▼
┌─────────────────────────────────────┐
│         PostgreSQL Database         │
│  Table: bookings                    │
│  UNIQUE(resource_id, start_time,    │
│         end_time) → conflict guard  │
└─────────────────────────────────────┘
```

---

## Project Structure

```
Campus-Resource-Booking/
├── index.js         # Main Express server — all API routes
├── init.sql         # Database schema initialization script
├── package.json     # Node.js project manifest and dependencies
├── Dockerfile       # Container image for deployment
├── .gitignore
└── k8s/             # Kubernetes deployment and service manifests
    ├── deployment.yaml
    └── service.yaml
```

---

## Database Schema

```sql
CREATE TABLE IF NOT EXISTS bookings (
    id          SERIAL PRIMARY KEY,
    resource_id VARCHAR(255) NOT NULL,       -- e.g. "lab-101", "study-room-B"
    student_id  VARCHAR(255) NOT NULL,       -- student or staff identifier
    start_time  TIMESTAMP NOT NULL,
    end_time    TIMESTAMP NOT NULL,
    UNIQUE (resource_id, start_time, end_time)  -- database-level conflict guard
);
```

The `UNIQUE` constraint is the critical safety mechanism — it's enforced by PostgreSQL directly, meaning even if two concurrent requests arrive simultaneously, only one will succeed. The other receives a `23505` error code which the API translates to a `409 Conflict` response.

---

## Setup & Installation

### Prerequisites
- Node.js 18+
- Docker (for PostgreSQL)

> **Dependencies are automatically isolated** via `node_modules/` — no virtual environment needed. Each project has its own `package.json` and dependencies never conflict across Node.js projects.

### Step 1 — Start PostgreSQL
```bash
docker run -d --name postgres \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=campus_booking \
  -p 5432:5432 \
  postgres:14-alpine
```

### Step 2 — Initialize the schema
```bash
# Linux / macOS
docker exec -i postgres psql -U postgres -d campus_booking < init.sql

# Windows (PowerShell)
Get-Content init.sql | docker exec -i postgres psql -U postgres -d campus_booking
```

Expected output:
```
CREATE TABLE
```

### Step 3 — Install dependencies
```bash
npm install
```

### Step 4 — Start the server
```bash
node index.js
# Campus Booking API running on port 3000
```

---

## API Reference

### `POST /api/book`

Create a new resource booking.

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `resource_id` | `string` | ✅ | Identifier of the resource (e.g. `"lab-101"`) |
| `student_id` | `string` | ✅ | Identifier of the student or staff member |
| `start_time` | `string` (ISO 8601) | ✅ | Booking start time |
| `end_time` | `string` (ISO 8601) | ✅ | Booking end time |

**Example Request:**
```bash
curl -X POST http://localhost:3000/api/book \
  -H "Content-Type: application/json" \
  -d '{
    "resource_id": "lab-101",
    "student_id": "stu-42",
    "start_time": "2026-08-01T09:00:00Z",
    "end_time": "2026-08-01T10:00:00Z"
  }'
```

**Success Response — `201 Created`:**
```json
{
  "success": true,
  "booking": {
    "id": 7,
    "resource_id": "lab-101",
    "student_id": "stu-42",
    "start_time": "2026-08-01T09:00:00.000Z",
    "end_time": "2026-08-01T10:00:00.000Z"
  }
}
```

**Conflict Response — `409 Conflict`:**
```json
{
  "error": "Time slot is already booked."
}
```

**Server Error — `500 Internal Server Error`:**
```json
{
  "error": "Database error."
}
```

---

## Kubernetes Deployment

Deployment manifests are available in the `k8s/` directory for cloud deployment.

```bash
# Apply all manifests
kubectl apply -f k8s/

# Check pod status
kubectl get pods -l app=campus-booking
```

---

## Tech Stack

| Component | Technology | Purpose |
|-----------|-----------|---------|
| API Server | Node.js + Express | HTTP routing and middleware |
| Database | PostgreSQL 14 | Persistent, ACID-compliant booking storage |
| DB Client | node-postgres (`pg`) | PostgreSQL connection pooling |
| Container | Docker | Portable, reproducible environment |
| Orchestration | Kubernetes | Horizontal scaling and high availability |

---

## License

MIT
