const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt'); // New

const dbPath = path.resolve(__dirname, 'agentflow.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error('Error connecting to database:', err.message);
    else console.log('Connected to SQLite database.');
});

// Create Tables
const schema = `
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role TEXT DEFAULT 'user',
        avatar TEXT,
        createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        color TEXT,
        createdAt TEXT
    );

    CREATE TABLE IF NOT EXISTS sprints (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        startDate TEXT,
        endDate TEXT,
        status TEXT, -- 'active', 'future', 'closed'
        projectId TEXT,
        createdAt TEXT,
        FOREIGN KEY (projectId) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        role TEXT,
        emoji TEXT,
        color TEXT,
        skills TEXT, -- JSON or separated string
        description TEXT
    );

    CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        assignee TEXT,
        priority TEXT,
        dueDate TEXT,
        status TEXT,
        tags TEXT,
        projectId TEXT,
        type TEXT DEFAULT 'Task', -- 'Epic', 'Feature', 'User Story', 'Task', 'Bug'
        sprintId TEXT,
        createdAt TEXT,
        updatedAt TEXT,
        listOrder INTEGER,
        FOREIGN KEY (projectId) REFERENCES projects(id),
        FOREIGN KEY (sprintId) REFERENCES sprints(id),
        FOREIGN KEY (assignee) REFERENCES agents(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        text TEXT NOT NULL,
        emoji TEXT,
        time TEXT,
        read INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS subtasks (
        id TEXT PRIMARY KEY,
        taskId TEXT NOT NULL,
        title TEXT NOT NULL,
        completed INTEGER DEFAULT 0,
        createdAt TEXT,
        FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS boards (
        id TEXT PRIMARY KEY,
        projectId TEXT NOT NULL,
        name TEXT NOT NULL,
        columns TEXT, -- JSON [{id, label, color}]
        isDefault INTEGER DEFAULT 0,
        createdAt TEXT,
        FOREIGN KEY (projectId) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS comments (
        id TEXT PRIMARY KEY,
        taskId TEXT NOT NULL,
        userId TEXT,
        username TEXT NOT NULL,
        text TEXT NOT NULL,
        createdAt TEXT,
        FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS work_item_links (
        id TEXT PRIMARY KEY,
        sourceId TEXT NOT NULL,
        targetId TEXT NOT NULL,
        linkType TEXT NOT NULL, -- 'parent', 'child', 'related', 'blocked-by', 'blocks', 'predecessor', 'successor'
        createdAt TEXT,
        FOREIGN KEY (sourceId) REFERENCES tasks(id) ON DELETE CASCADE,
        FOREIGN KEY (targetId) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS saved_queries (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        filters TEXT NOT NULL, -- JSON { assignee, priority, status, search, type, sprintId }
        projectId TEXT,
        userId TEXT,
        createdAt TEXT,
        FOREIGN KEY (projectId) REFERENCES projects(id)
    );

    CREATE TABLE IF NOT EXISTS task_history (
        id TEXT PRIMARY KEY,
        taskId TEXT NOT NULL,
        userId TEXT,
        username TEXT NOT NULL,
        field TEXT NOT NULL,
        oldValue TEXT,
        newValue TEXT,
        createdAt TEXT,
        FOREIGN KEY (taskId) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS task_templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        data TEXT NOT NULL, -- JSON { title, description, priority, type, tags, assignee }
        projectId TEXT,
        createdAt TEXT,
        FOREIGN KEY (projectId) REFERENCES projects(id)
    );
`;


// Seed Data
const seedProjects = [
    { id: 'proj-1', name: 'Website Redesign', description: 'Complete overhaul of the company website with modern design and improved UX.', color: 'hsl(245, 85%, 65%)', createdAt: new Date().toISOString() },
    { id: 'proj-2', name: 'Mobile App MVP', description: 'Build the first version of our cross-platform mobile application.', color: 'hsl(340, 82%, 62%)', createdAt: new Date().toISOString() },
    { id: 'proj-3', name: 'API Platform', description: 'Design and develop the public API platform for third-party integrations.', color: 'hsl(160, 75%, 50%)', createdAt: new Date().toISOString() }
];

const defaultColumns = JSON.stringify([
    { id: 'todo', label: 'To Do', color: 'var(--status-todo)' },
    { id: 'inprogress', label: 'In Progress', color: 'var(--status-inprogress)' },
    { id: 'review', label: 'In Review', color: 'var(--status-review)' },
    { id: 'done', label: 'Done', color: 'var(--status-done)' }
]);

const seedBoards = [
    { id: 'board-1', projectId: 'proj-1', name: 'Main Board', columns: defaultColumns, isDefault: 1, createdAt: new Date().toISOString() },
    { id: 'board-2', projectId: 'proj-2', name: 'MVP Board', columns: defaultColumns, isDefault: 1, createdAt: new Date().toISOString() },
    { id: 'board-3', projectId: 'proj-3', name: 'API Board', columns: defaultColumns, isDefault: 1, createdAt: new Date().toISOString() }
];

const seedTasks = [
    { id: 't-001', title: 'Define project scope & milestones', description: 'Create comprehensive project brief with timelines and deliverables.', status: 'done', priority: 'critical', assignee: 'pm', dueDate: '2026-01-20', tags: 'planning', projectId: 'proj-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), listOrder: 0 },
    { id: 't-002', title: 'Gather stakeholder requirements', description: 'Interview key stakeholders and document requirements.', status: 'done', priority: 'high', assignee: 'analyst', dueDate: '2026-01-25', tags: 'research,requirements', projectId: 'proj-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), listOrder: 1 },
    { id: 't-005', title: 'Design visual mockups', description: 'High-fidelity mockups based on approved wireframes.', status: 'review', priority: 'high', assignee: 'designer', dueDate: '2026-02-10', tags: 'design,mockups', projectId: 'proj-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), listOrder: 0 },
    { id: 't-006', title: 'Implement design system & tokens', description: 'CSS custom properties, typography, spacing, and color system.', status: 'inprogress', priority: 'high', assignee: 'frontend', dueDate: '2026-02-14', tags: 'frontend,css', projectId: 'proj-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), listOrder: 0 },
    { id: 't-009', title: 'Build homepage components', description: 'Hero, features grid, testimonials, and CTA sections.', status: 'todo', priority: 'high', assignee: 'frontend', dueDate: '2026-02-18', tags: 'frontend,components', projectId: 'proj-1', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), listOrder: 0 }
];

const seedSubtasks = [
    { id: 'st-001', taskId: 't-001', title: 'Start with high-level goals', completed: 1, createdAt: new Date().toISOString() },
    { id: 'st-002', taskId: 't-001', title: 'Breakdown into sprints', completed: 1, createdAt: new Date().toISOString() },
    { id: 'st-003', taskId: 't-009', title: 'Hero Section HTML', completed: 0, createdAt: new Date().toISOString() },
    { id: 'st-004', taskId: 't-009', title: 'Responsive CSS', completed: 0, createdAt: new Date().toISOString() }
];

db.serialize(() => {
    db.exec(schema, (err) => {
        if (err) return console.error(err.message);

        // Seed Users
        db.get("SELECT count(*) as count FROM users", async (err, row) => {
            if (row.count === 0) {
                console.log("Seeding users...");
                const hashedPassword = await bcrypt.hash('admin', 10);
                const userStmt = db.prepare("INSERT INTO users VALUES (?, ?, ?, ?, ?, ?)");
                userStmt.run(uuidv4(), 'admin', hashedPassword, 'admin', '👨‍💻', new Date().toISOString());
                userStmt.finalize();
            }
        });

        // Ensure tasks table has new columns (Migration)
        db.run("ALTER TABLE tasks ADD COLUMN type TEXT DEFAULT 'Task'", (err) => {
            if (err && !err.message.includes('duplicate column')) {
                // Ignore duplicate column error, log others
                console.error("Migration: type column add error (info only):", err.message);
            }
        });
        db.run("ALTER TABLE tasks ADD COLUMN sprintId TEXT", (err) => {
            if (err && !err.message.includes('duplicate column')) {
                // Ignore duplicate column error
                console.error("Migration: sprintId column add error (info only):", err.message);
            }
        });


        const seedAgents = [
            { id: 'pm', name: 'Alex Morgan', role: 'Project Manager', emoji: '🎯', color: 'hsl(245, 85%, 65%)', skills: 'Scrum,Roadmapping,Sprint Planning', description: 'Drives project focus and timelines.' },
            { id: 'analyst', name: 'Jordan Lee', role: 'Business Analyst', emoji: '📊', color: 'hsl(190, 90%, 55%)', skills: 'Requirements,User Stories,Data Modeling', description: 'Translates business needs into requirements.' },
            { id: 'architect', name: 'Sam Rivera', role: 'Software Architect', emoji: '🏗️', color: 'hsl(38, 95%, 60%)', skills: 'System Design,API Design,Scalability', description: 'Designs system architecture.' },
            { id: 'backend', name: 'Casey Chen', role: 'Back-end Developer', emoji: '⚙️', color: 'hsl(160, 75%, 50%)', skills: 'Node.js,Python,Databases,Security', description: 'Implements server logic and APIs.' },
            { id: 'frontend', name: 'Riley Kim', role: 'Front-end Developer', emoji: '🎨', color: 'hsl(340, 82%, 62%)', skills: 'React,CSS,TypeScript,Animations', description: 'Builds responsive UI components.' },
            { id: 'designer', name: 'Taylor Park', role: 'UX/Graphic Designer', emoji: '✨', color: 'hsl(280, 80%, 65%)', skills: 'Figma,User Research,Prototyping', description: 'Creates intuitive user experiences.' },
            { id: 'tester', name: 'Morgan Davis', role: 'Quality Tester', emoji: '🧪', color: 'hsl(170, 70%, 50%)', skills: 'Automation,Regression,Bug Tracking', description: 'Ensures software quality.' }
        ];

        // Seed Agents
        db.get("SELECT count(*) as count FROM agents", (err, row) => {
            if (row.count === 0) {
                console.log("Seeding agents...");
                const stmt = db.prepare("INSERT INTO agents VALUES (?, ?, ?, ?, ?, ?, ?)");
                seedAgents.forEach(a => stmt.run(a.id, a.name, a.role, a.emoji, a.color, a.skills, a.description));
                stmt.finalize();
            }
        });

        // Check if projects exist, if not, seed
        db.get("SELECT count(*) as count FROM projects", (err, row) => {
            if (row.count === 0) {
                console.log("Seeding database...");
                const projStmt = db.prepare("INSERT INTO projects VALUES (?, ?, ?, ?, ?)");
                seedProjects.forEach(p => projStmt.run(p.id, p.name, p.description, p.color, p.createdAt));
                projStmt.finalize();

                const taskStmt = db.prepare("INSERT INTO tasks (id, title, description, assignee, priority, dueDate, status, tags, projectId, type, sprintId, createdAt, updatedAt, listOrder) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
                seedTasks.forEach(t => taskStmt.run(t.id, t.title, t.description, t.assignee, t.priority, t.dueDate, t.status, t.tags, t.projectId, t.type || 'Task', t.sprintId || null, t.createdAt, t.updatedAt, t.listOrder));
                taskStmt.finalize();

                // Seed Subtasks
                const stStmt = db.prepare("INSERT INTO subtasks (id, taskId, title, completed, createdAt) VALUES (?, ?, ?, ?, ?)");
                seedSubtasks.forEach(st => stStmt.run(st.id, st.taskId, st.title, st.completed, st.createdAt));
                stStmt.finalize();
            }
        });

        // Seed Boards if not exist
        db.get("SELECT count(*) as count FROM boards", (err, row) => {
            if (row.count === 0) {
                console.log("Seeding boards...");
                const boardStmt = db.prepare("INSERT INTO boards VALUES (?, ?, ?, ?, ?, ?)");
                seedBoards.forEach(b => boardStmt.run(b.id, b.projectId, b.name, b.columns, b.isDefault, b.createdAt));
                boardStmt.finalize();
            }
        });
    });
});

module.exports = db;
