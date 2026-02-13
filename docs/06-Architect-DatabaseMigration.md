# IMPLEMENATION PLAN: Database Migration
## Prepared by: Architect Agent & Backend Developer Agent
## Date: 2026-02-12

---

## 1. 🟥 Current Architecture (Client-Side Only)
- **Frontend**: HTML/JS Application
- **Storage**: Browser `localStorage` (JSON text)
- **Pros**: Zero setup, instant speed, works offline
- **Cons**: Data lost if cache cleared, no collaboration, insecure

```mermaid
[User Browser] <---> [LocalStorage (Browser)]
```

---

## 2. 🟢 Target Architecture (Full Stack)
We need to introduce two new layers: a **API Server** and a **Database**.

```mermaid
[User Browser] <--- HTTP/JSON ---> [Node.js API Server] <--- SQL ---> [PostgreSQL / SQLite Database]
```

### Layer A: The Database (Storage)
We need a place to store data permanently.
- **Recommendation**: **PostgreSQL** (Production standard) or **SQLite** (Great for local/embedded).
- **Schema**: We need to create tables for `Projects`, `Tasks`, and `Agents`.

### Layer B: The API Server (The Brain)
We need a server to securely talk to the database. The frontend cannot talk to the database directly (this is a major security risk).
- **Technology**: **Node.js** with **Express.js**.
- **Role**: Validates data, authenticates users, reads/writes to the DB.

### Layer C: Frontend Refactor
We need to change `app.js` to stop reading simple variables and start making network requests.
- **Old**: `Store.push(task)` (Instant)
- **New**: `await fetch('/api/tasks', { method: 'POST', body: ... })` (Async)

---

## 3. 🛠️ Step-by-Step Implementation Guide

### Step 1: Initialize Backend Project
Create a `server/` directory and install dependencies:
```bash
npm init -y
npm install express sqlite3 sequelize cors
```

### Step 2: Define Database Models
Create the table structure (Schema) for our data.
```sql
CREATE TABLE tasks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  status TEXT DEFAULT 'todo',
  priority TEXT DEFAULT 'medium',
  ...
);
```

### Step 3: Create API Endpoints
Build the routes that the frontend will call:
- `GET /api/tasks` - Retrieve all tasks
- `POST /api/tasks` - Create a new task
- `PUT /api/tasks/:id` - Update a task
- `DELETE /api/tasks/:id` - Delete a task

### Step 4: Update Frontend (Client)
Modify `app.js` to replace the `Store` logic:
```javascript
// BEFORE
localStorage.setItem('tasks', JSON.stringify(tasks));

// AFTER
await fetch('http://localhost:3000/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task)
});
```

---

## 🚀 Recommendation
For this project, I recommend we start with **SQLite**. It allows us to have a "real" SQL database saved as a single file (`database.sqlite`) in your project folder. No complex installation required, but acts exactly like a professional database.
