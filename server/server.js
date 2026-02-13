const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const app = express();
const port = 3000;
const JWT_SECRET = 'agentflow-super-secret-key'; // In prod, use environment variable

app.use(cors());
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, '../')));

// === AUTH MIDDLEWARE ===
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
}

// === API ROUTES ===

// --- AUTH ---
app.post('/api/auth/register', async (req, res) => {
    const { username, password, role, avatar } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const id = uuidv4();
        const createdAt = new Date().toISOString();

        db.run("INSERT INTO users (id, username, password, role, avatar, createdAt) VALUES (?, ?, ?, ?, ?, ?)",
            [id, username, hashedPassword, role || 'user', avatar || '👤', createdAt],
            function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE constraint failed')) return res.status(400).json({ error: 'Username already exists' });
                    return res.status(500).json({ error: err.message });
                }
                res.status(201).json({ message: 'User created' });
            }
        );
    } catch (e) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body;
    db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(400).json({ error: 'User not found' });

        try {
            if (await bcrypt.compare(password, user.password)) {
                // Generate Token
                const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
                res.json({ token, user: { id: user.id, username: user.username, role: user.role, avatar: user.avatar } });
            } else {
                res.status(403).json({ error: 'Invalid password' });
            }
        } catch (e) {
            res.status(500).json({ error: 'Internal server error' });
        }
    });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
    res.json(req.user);
});


// --- TASKS (Protected) ---
app.get('/api/tasks', authenticateToken, (req, res) => {
    db.all("SELECT * FROM tasks", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        const tasks = rows.map(t => ({
            ...t,
            tags: t.tags ? t.tags.split(',') : []
        }));
        res.json(tasks);
    });
});

app.post('/api/tasks', authenticateToken, (req, res) => {
    const { id, title, description, assignee, priority, dueDate, status, tags, projectId, type, sprintId, createdAt, updatedAt, listOrder } = req.body;
    const sql = `INSERT INTO tasks (id, title, description, assignee, priority, dueDate, status, tags, projectId, type, sprintId, createdAt, updatedAt, listOrder) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const tagString = Array.isArray(tags) ? tags.join(',') : tags;

    db.run(sql, [id, title, description, assignee, priority, dueDate, status, tagString, projectId, type || 'Task', sprintId, createdAt, updatedAt, listOrder], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id, ...req.body });
    });
});

app.put('/api/tasks/:id', authenticateToken, (req, res) => {
    const { title, description, assignee, priority, dueDate, status, tags, type, sprintId, updatedAt, listOrder } = req.body;
    const sql = `UPDATE tasks SET title=?, description=?, assignee=?, priority=?, dueDate=?, status=?, tags=?, type=?, sprintId=?, updatedAt=?, listOrder=? WHERE id=?`;
    const tagString = Array.isArray(tags) ? tags.join(',') : tags;

    db.run(sql, [title, description, assignee, priority, dueDate, status, tagString, type, sprintId, updatedAt, listOrder, req.params.id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Updated', changes: this.changes });
    });
});

app.delete('/api/tasks/:id', authenticateToken, (req, res) => {
    db.run("DELETE FROM tasks WHERE id = ?", req.params.id, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Deleted', changes: this.changes });
    });
});

// --- SPRINTS (Protected) ---
app.get('/api/sprints', authenticateToken, (req, res) => {
    const { projectId } = req.query;
    let sql = "SELECT * FROM sprints";
    let params = [];
    if (projectId) {
        sql += " WHERE projectId = ?";
        params.push(projectId);
    }
    sql += " ORDER BY startDate ASC";

    db.all(sql, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/sprints', authenticateToken, (req, res) => {
    const { id, name, startDate, endDate, status, projectId, createdAt } = req.body;
    const sql = "INSERT INTO sprints (id, name, startDate, endDate, status, projectId, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?)";
    db.run(sql, [id, name, startDate, endDate, status, projectId, createdAt], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id, ...req.body });
    });
});

// --- PROJECTS (Protected) ---
app.get('/api/projects', authenticateToken, (req, res) => {
    db.all("SELECT * FROM projects", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/projects', authenticateToken, (req, res) => {
    const { id, name, description, color, createdAt } = req.body;
    const sql = "INSERT INTO projects (id, name, description, color, createdAt) VALUES (?, ?, ?, ?, ?)";
    db.run(sql, [id, name, description, color, createdAt], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id, ...req.body });
    });
});

// --- NOTIFICATIONS (Protected) ---
app.get('/api/notifications', authenticateToken, (req, res) => {
    db.all("SELECT * FROM notifications ORDER BY time DESC LIMIT 20", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/notifications', authenticateToken, (req, res) => {
    const { id, text, emoji, time, read } = req.body;
    const sql = "INSERT INTO notifications (id, text, emoji, time, read) VALUES (?, ?, ?, ?, ?)";
    db.run(sql, [id, text, emoji, time, read ? 1 : 0], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id, ...req.body });
    });
});


// --- SUBTASKS (Protected) ---
app.get('/api/subtasks', authenticateToken, (req, res) => {
    db.all("SELECT * FROM subtasks", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/subtasks', authenticateToken, (req, res) => {
    const { id, taskId, title, completed, createdAt } = req.body;
    const sql = "INSERT INTO subtasks (id, taskId, title, completed, createdAt) VALUES (?, ?, ?, ?, ?)";
    db.run(sql, [id, taskId, title, completed ? 1 : 0, createdAt], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id, ...req.body });
    });
});

app.put('/api/subtasks/:id', authenticateToken, (req, res) => {
    const { title, completed } = req.body;
    const sql = "UPDATE subtasks SET title = COALESCE(?, title), completed = COALESCE(?, completed) WHERE id = ?";
    db.run(sql, [title, completed !== undefined ? (completed ? 1 : 0) : null, req.params.id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Updated', changes: this.changes });
    });
});

app.delete('/api/subtasks/:id', authenticateToken, (req, res) => {
    db.run("DELETE FROM subtasks WHERE id = ?", req.params.id, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Deleted', changes: this.changes });
    });
});


// Start Server
app.listen(port, () => {
    console.log(`AgentFlow Backend running at http://localhost:${port}`);
});
