/* ==========================================
   AgentFlow Application — by Frontend Developer Agent
   ========================================== */

// ===== STATE STORE (Architect pattern) =====
const API_URL = '/api'; // Relative path since frontend is served by backend

const Store = {
    _state: {
        user: null, // New
        token: localStorage.getItem('agentflow_token') || null, // New
        tasks: [],
        subtasks: [], // New
        sprints: [],
        projects: [],
        notifications: [],
        currentView: 'dashboard',
        currentProject: 'proj-1',
        filters: { assignee: '', priority: '', search: '' }
    },
    _listeners: [],

    getState() { return this._state; },

    async dispatch(action, payload) {
        // OPTIMISTIC UPDATES: Update UI immediately, then sync
        switch (action) {
            case 'LOGIN_SUCCESS':
                this._state.token = payload.token;
                this._state.user = payload.user;
                localStorage.setItem('agentflow_token', payload.token);
                // Fetch data after login
                this.fetchInitialData();
                break;
            case 'LOGOUT':
                this._state.token = null;
                this._state.user = null;
                localStorage.removeItem('agentflow_token');
                window.location.reload();
                break;
            case 'INIT_DATA':
                this._state.tasks = payload.tasks || [];
                this._state.subtasks = payload.subtasks || [];
                this._state.sprints = payload.sprints || []; // New
                this._state.projects = payload.projects || [];
                this._state.notifications = payload.notifications || [];
                // Set initial current project if exists and not set or invalid
                if (this._state.projects.length > 0) {
                    const currentExists = this._state.projects.find(p => p.id === this._state.currentProject);
                    if (!currentExists) this._state.currentProject = this._state.projects[0].id;
                }
                break;
            case 'SET_VIEW':
                this._state.currentView = payload;
                break;
            case 'SET_PROJECT':
                this._state.currentProject = payload;
                break;
            case 'ADD_TASK':
                this._state.tasks.push(payload);
                this._apiCall('/tasks', 'POST', payload);
                this._addNotification(`New task "${payload.title}" created`);
                break;
            case 'UPDATE_TASK':
                this._state.tasks = this._state.tasks.map(t => t.id === payload.id ? { ...t, ...payload, updatedAt: new Date().toISOString() } : t);
                this._apiCall(`/tasks/${payload.id}`, 'PUT', payload);
                break;
            case 'DELETE_TASK':
                this._state.tasks = this._state.tasks.filter(t => t.id !== payload);
                this._apiCall(`/tasks/${payload}`, 'DELETE');
                break;
            case 'MOVE_TASK':
                this._state.tasks = this._state.tasks.map(t => t.id === payload.id ? { ...t, status: payload.status, updatedAt: new Date().toISOString() } : t);
                this._apiCall(`/tasks/${payload.id}`, 'PUT', { status: payload.status, updatedAt: new Date().toISOString() });
                const agent = getAgentById(this._state.tasks.find(t => t.id === payload.id)?.assignee);
                if (agent) this._addNotification(`<strong>${agent.name}</strong> moved a task to ${getStatusLabel(payload.status)}`);
                break;
            case 'SET_FILTER':
                this._state.filters = { ...this._state.filters, ...payload };
                break;
            case 'ADD_PROJECT':
                this._state.projects.push(payload);
                this._apiCall('/projects', 'POST', payload);
                break;
            case 'MARK_NOTIFICATIONS_READ':
                this._state.notifications = this._state.notifications.map(n => ({ ...n, read: true }));
                break;
            // SUBTASKS
            case 'ADD_SUBTASK':
                this._state.subtasks.push(payload);
                this._apiCall('/subtasks', 'POST', payload);
                break;
            case 'TOGGLE_SUBTASK':
                this._state.subtasks = this._state.subtasks.map(s => s.id === payload.id ? { ...s, completed: payload.completed } : s);
                this._apiCall(`/subtasks/${payload.id}`, 'PUT', { completed: payload.completed });
                break;
            case 'DELETE_SUBTASK':
                this._state.subtasks = this._state.subtasks.filter(s => s.id !== payload);
                this._apiCall(`/subtasks/${payload}`, 'DELETE');
                break;
            // SPRINTS
            case 'ADD_SPRINT':
                this._state.sprints.push(payload);
                this._apiCall('/sprints', 'POST', payload);
                break;
        }

        this._notify();
    },

    async _apiCall(endpoint, method = 'GET', body = null) {
        // Auth Guard: Skip if no token (except for auth routes)
        if (!this._state.token && !endpoint.includes('/auth/')) return;

        try {
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this._state.token}`
                }
            };
            if (body) options.body = JSON.stringify(body);
            const res = await fetch(API_URL + endpoint, options);

            if (res.status === 401 || res.status === 403) {
                // Token expired or invalid
                this.dispatch('LOGOUT');
                return;
            }

            if (!res.ok) {
                try {
                    const err = await res.json();
                    throw new Error(err.error || 'API Error');
                } catch (jsonErr) {
                    throw new Error('API Error: ' + res.statusText);
                }
            }
            return await res.json();
        } catch (e) {
            console.error('API Sync Error:', e);
            throw e;
        }
    },

    _addNotification(text) {
        const notif = {
            id: generateId(), text, emoji: '📋',
            time: new Date().toISOString(), read: false
        };
        // Optimistic add
        this._state.notifications.unshift(notif);
        if (this._state.notifications.length > 20) this._state.notifications.pop();
        // Sync
        this._apiCall('/notifications', 'POST', notif);
    },

    subscribe(fn) { this._listeners.push(fn); },
    _notify() { this._listeners.forEach(fn => fn(this._state)); },

    async fetchInitialData() {
        if (!this._state.token) return;

        try {
            // First fetch user profile
            const user = await this._apiCall('/auth/me');
            this._state.user = user;
            updateUserAvatar(user);

            const [tasks, subtasks, sprints, projects, notifications] = await Promise.all([
                this._apiCall('/tasks'),
                this._apiCall('/subtasks'),
                this._apiCall(`/sprints?projectId=${this._state.currentProject}`), // Fetch sprints
                this._apiCall('/projects'),
                this._apiCall('/notifications')
            ]);

            this.dispatch('INIT_DATA', {
                tasks: tasks || [],
                subtasks: subtasks || [],
                sprints: sprints || [],
                projects: projects || [],
                notifications: notifications || []
            });
        } catch (e) {
            console.error("Failed to fetch initial data:", e);
        }
    }

};

// ===== DOM REFERENCES =====
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

// ===== INITIALIZE =====
document.addEventListener('DOMContentLoaded', () => {
    Store.subscribe(render);
    setupEventListeners();
    setupAuth();
    render(Store.getState());
});

// ===== AUTH UI =====
function setupAuth() {
    const overlay = $('#auth-overlay');
    // Check if logged in
    if (!Store.getState().token) {
        overlay.style.display = 'flex';
    } else {
        overlay.style.display = 'none';
        Store.fetchInitialData();
    }

    // Toggle Login/Register
    let isRegistering = false;
    $('#auth-switch-btn').addEventListener('click', (e) => {
        e.preventDefault();
        isRegistering = !isRegistering;
        $('#auth-title').textContent = isRegistering ? 'Create Account' : 'Welcome back';
        $('#auth-subtitle').textContent = isRegistering ? 'Join the team' : 'Sign in to your account';
        $('#auth-switch-btn').textContent = isRegistering ? 'Sign In' : 'Create account';
        $('#auth-switch-text').textContent = isRegistering ? 'Already have an account?' : "Don't have an account?";
        $('#auth-form button').textContent = isRegistering ? 'Sign Up' : 'Sign In';
        $('#register-fields').style.display = isRegistering ? 'block' : 'none';
    });

    // Handle Submit
    $('#auth-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = $('#auth-username').value;
        const password = $('#auth-password').value;
        const role = $('#auth-role').value;
        const errorDiv = $('#auth-error');

        errorDiv.style.display = 'none';
        errorDiv.textContent = '';

        try {
            const endpoint = isRegistering ? '/auth/register' : '/auth/login';
            const body = isRegistering
                ? { username, password, role, avatar: '👤' }
                : { username, password };

            // We call fetch directly here because _apiCall handles protected routes, but this is public
            const res = await fetch(API_URL + endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.error || 'Authentication failed');
            }

            const data = await res.json();

            if (isRegistering) {
                // Auto login after register
                const loginRes = await fetch(API_URL + '/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const loginData = await loginRes.json();
                Store.dispatch('LOGIN_SUCCESS', loginData);
            } else {
                Store.dispatch('LOGIN_SUCCESS', data);
            }

            overlay.style.display = 'none';
        } catch (err) {
            errorDiv.textContent = err.message;
            errorDiv.style.display = 'block';
        }
    });

    // User Avatar Logic
    const avatar = $('#user-avatar');
    if (avatar) {
        avatar.onclick = () => {
            if (confirm('Log out?')) Store.dispatch('LOGOUT');
        };
    }
}

function updateUserAvatar(user) {
    if (!user) return;
    const avatar = $('#user-avatar');
    if (avatar) {
        avatar.innerHTML = user.avatar || '👤';
        avatar.title = user.username + ' (' + user.role + ')';
    }
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    // Navigation
    $$('.nav-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const view = item.dataset.view;
            if (view) Store.dispatch('SET_VIEW', view);
        });
    });

    // Sidebar toggle
    $('#sidebar-toggle').addEventListener('click', () => {
        $('#sidebar').classList.toggle('collapsed');
    });

    // Mobile menu
    $('#mobile-menu-btn').addEventListener('click', () => {
        $('#sidebar').classList.toggle('mobile-open');
    });

    // Task modal
    $('#add-task-btn').addEventListener('click', () => openTaskModal(null));
    $('#modal-close').addEventListener('click', closeTaskModal);
    $('#modal-cancel').addEventListener('click', closeTaskModal);
    $('#add-subtask-btn').addEventListener('click', addSubtaskFromModal);
    $('#new-subtask-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addSubtaskFromModal();
        }
    });
    $('#task-modal').addEventListener('click', (e) => {
        if (e.target === $('#task-modal')) closeTaskModal();
    });

    // Task form
    $('#task-form').addEventListener('submit', handleTaskSubmit);

    // Notifications
    $('#notification-btn').addEventListener('click', toggleNotifications);
    $('#mark-all-read').addEventListener('click', () => {
        Store.dispatch('MARK_NOTIFICATIONS_READ');
        updateNotificationBadge();
    });

    // Search
    $('#search-input').addEventListener('input', (e) => {
        Store.dispatch('SET_FILTER', { search: e.target.value });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeTaskModal();
            hideNotifications();
        }
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
            e.preventDefault();
            $('#search-input').focus();
        }
    });

    // Close notifications on click outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.notification-panel') && !e.target.closest('.notification-btn')) {
            hideNotifications();
        }
    });
}

// ===== MODAL =====
let editingTaskId = null;

function openTaskModal(taskId) {
    editingTaskId = typeof taskId === 'string' ? taskId : null;
    const modal = $('#task-modal');
    const subtaskGroup = $('#modal-subtasks-group');

    if (editingTaskId) {
        const task = Store.getState().tasks.find(t => t.id === editingTaskId);
        if (task) {
            $('#task-title').value = task.title;
            $('#task-description').value = task.description || '';
            $('#task-assignee').value = task.assignee || '';
            $('#task-priority').value = task.priority;
            $('#task-due').value = task.dueDate || '';
            $('#task-status').value = task.status;
            $('#task-type').value = task.type || 'Task'; // New
            $('#task-sprint').value = task.sprintId || ''; // New
            $('#task-tags').value = (task.tags || []).join(', ');
            $('.modal-header h2').textContent = 'Edit Task';

            // Subtasks
            subtaskGroup.style.display = 'block';
            renderModalSubtasks(editingTaskId);
        }
    } else {
        $('#task-form').reset();
        $('.modal-header h2').textContent = 'Create New Task';
        subtaskGroup.style.display = 'none'; // distinct creation flow
        $('#subtasks-list').innerHTML = '';
    }

    // Populate Sprints Dropdown
    const sprintSelect = $('#task-sprint');
    const sprints = Store.getState().sprints.filter(s => s.projectId === Store.getState().currentProject);
    sprintSelect.innerHTML = '<option value="">No Sprint (Backlog)</option>' +
        sprints.map(s => `<option value="${s.id}">${s.name} (${s.status})</option>`).join('');

    if (editingTaskId) {
        const t = Store.getState().tasks.find(t => t.id === editingTaskId);
        if (t && t.sprintId) sprintSelect.value = t.sprintId;
    }

    modal.style.display = 'flex';
}

function renderModalSubtasks(taskId) {
    const subtasks = Store.getState().subtasks.filter(s => s.taskId === taskId);
    const list = $('#subtasks-list');
    list.innerHTML = subtasks.map(s => `
        <div class="subtask-item" style="display:flex;align-items:center;gap:8px;background:var(--bg-tertiary);padding:8px;border-radius:var(--radius-md);">
            <input type="checkbox" ${s.completed ? 'checked' : ''} onchange="toggleSubtask('${s.id}', this.checked)">
            <input type="text" value="${s.title}" style="flex:1;background:transparent;border:none;color:var(--text-primary);text-decoration:${s.completed ? 'line-through' : 'none'};opacity:${s.completed ? 0.7 : 1}" readonly>
            <button onclick="deleteSubtask('${s.id}')" style="background:none;border:none;color:var(--text-tertiary);cursor:pointer;padding:4px;" title="Delete">✕</button>
        </div>
    `).join('');
}

function addSubtaskFromModal() {
    if (!editingTaskId) return;
    const input = $('#new-subtask-input');
    const title = input.value.trim();
    if (title) {
        Store.dispatch('ADD_SUBTASK', {
            id: generateId(),
            taskId: editingTaskId,
            title,
            completed: 0,
            createdAt: new Date().toISOString()
        });
        input.value = '';
        setTimeout(() => renderModalSubtasks(editingTaskId), 50); // Small delay to allow state update
    }
}

window.toggleSubtask = (id, checked) => {
    Store.dispatch('TOGGLE_SUBTASK', { id, completed: checked ? 1 : 0 });
    const input = $(`input[onchange="toggleSubtask('${id}', this.checked)"]`).nextElementSibling;
    if (input) {
        input.style.textDecoration = checked ? 'line-through' : 'none';
        input.style.opacity = checked ? '0.7' : '1';
    }
};

window.deleteSubtask = (id) => {
    if (confirm('Delete subtask?')) {
        Store.dispatch('DELETE_SUBTASK', id);
        setTimeout(() => renderModalSubtasks(editingTaskId), 50);
    }
};

function closeTaskModal() {
    $('#task-modal').style.display = 'none';
    editingTaskId = null;
}

function handleTaskSubmit(e) {
    e.preventDefault();
    const taskData = {
        title: $('#task-title').value.trim(),
        description: $('#task-description').value.trim(),
        assignee: $('#task-assignee').value,
        priority: $('#task-priority').value,
        dueDate: $('#task-due').value,
        status: $('#task-status').value,
        tags: $('#task-tags').value.split(',').map(t => t.trim()).filter(Boolean),
        projectId: Store.getState().currentProject,
        type: $('#task-type').value, // New
        sprintId: $('#task-sprint').value || null, // New
        updatedAt: new Date().toISOString()
    };

    if (editingTaskId) {
        Store.dispatch('UPDATE_TASK', { id: editingTaskId, ...taskData });
    } else {
        Store.dispatch('ADD_TASK', {
            id: generateId(),
            ...taskData,
            createdAt: new Date().toISOString(),
            order: Store.getState().tasks.filter(t => t.status === taskData.status).length
        });
    }
    closeTaskModal();
}

// ===== NOTIFICATIONS =====
function toggleNotifications() {
    const panel = $('#notification-panel');
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    renderNotifications();
}
function hideNotifications() { $('#notification-panel').style.display = 'none'; }

function renderNotifications() {
    const { notifications } = Store.getState();
    $('#notification-list').innerHTML = notifications.length === 0
        ? '<div class="empty-state"><div class="empty-state-icon">🔔</div><div class="empty-state-text">No notifications</div></div>'
        : notifications.map(n => `
            <div class="notification-item ${n.read ? '' : 'unread'}">
                <div class="notif-icon">${n.emoji}</div>
                <div class="notif-content">
                    <div class="notif-text">${n.text}</div>
                    <div class="notif-time">${n.time}</div>
                </div>
                ${n.read ? '' : '<div class="notif-dot"></div>'}
            </div>
        `).join('');
}

function updateNotificationBadge() {
    const count = Store.getState().notifications.filter(n => !n.read).length;
    const badge = $('.notification-badge');
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
}

// ===== MAIN RENDER =====
function render(state) {
    // Update nav
    $$('.nav-item').forEach(item => {
        item.classList.toggle('active', item.dataset.view === state.currentView);
    });
    $('#breadcrumb-page').textContent = getViewTitle(state.currentView);
    updateNotificationBadge();
    updateSidebarProgress(state);

    // Render view
    const content = $('#content-area');
    switch (state.currentView) {
        case 'dashboard': content.innerHTML = renderDashboard(state); break;
        case 'board': content.innerHTML = renderBoard(state); setupDragAndDrop(); break;
        case 'timeline': content.innerHTML = renderTimeline(state); break;
        case 'agents': content.innerHTML = renderAgents(state); break;
        case 'workload': content.innerHTML = renderWorkload(state); break;
        case 'projects': content.innerHTML = renderProjects(state); break;
        case 'backlog': content.innerHTML = renderBacklog(state); break; // New
        case 'sprints': content.innerHTML = renderSprints(state); break; // New
        case 'settings': content.innerHTML = renderSettings(); break;
        default: content.innerHTML = renderDashboard(state);
    }
    attachContentListeners();
}

function getViewTitle(view) {
    const map = { dashboard: 'Dashboard', board: 'Kanban Board', timeline: 'Timeline', agents: 'Team Agents', workload: 'Workload', projects: 'Projects', settings: 'Settings', backlog: 'Backlog', sprints: 'Sprints' };
    return map[view] || 'Dashboard';
}

function updateSidebarProgress(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    const done = tasks.filter(t => t.status === 'done').length;
    const pct = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;
    const ring = $('#sidebar-progress-ring');
    if (ring) ring.setAttribute('stroke-dasharray', `${pct}, 100`);
    const val = $('#sidebar-progress-value');
    if (val) val.textContent = `${pct}%`;
}

// ===== DASHBOARD VIEW =====
function renderDashboard(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    const total = tasks.length;
    const done = tasks.filter(t => t.status === 'done').length;
    const inProgress = tasks.filter(t => t.status === 'inprogress').length;
    const overdue = tasks.filter(t => isOverdue(t.dueDate) && t.status !== 'done').length;

    return `
        <div class="view-header">
            <h1 class="view-title">Dashboard</h1>
            <p class="view-subtitle">Overview of your project progress and team activity</p>
        </div>
        <div class="stats-grid">
            <div class="stat-card stagger-in" style="--card-accent: var(--accent-pm); animation-delay: 0s">
                <div class="stat-icon" style="background: rgba(99,102,241,0.15); color: var(--accent-pm);">📋</div>
                <div class="stat-value">${total}</div>
                <div class="stat-label">Total Tasks</div>
                <div class="stat-trend up">↑ Active project</div>
            </div>
            <div class="stat-card stagger-in" style="--card-accent: var(--status-done); animation-delay: 0.05s">
                <div class="stat-icon" style="background: rgba(34,197,94,0.15); color: var(--status-done);">✅</div>
                <div class="stat-value">${done}</div>
                <div class="stat-label">Completed</div>
                <div class="stat-trend up">${total > 0 ? Math.round((done / total) * 100) : 0}% done</div>
            </div>
            <div class="stat-card stagger-in" style="--card-accent: var(--status-inprogress); animation-delay: 0.1s">
                <div class="stat-icon" style="background: rgba(59,130,246,0.15); color: var(--status-inprogress);">🔄</div>
                <div class="stat-value">${inProgress}</div>
                <div class="stat-label">In Progress</div>
                <div class="stat-trend up">Active now</div>
            </div>
            <div class="stat-card stagger-in" style="--card-accent: var(--priority-critical); animation-delay: 0.15s">
                <div class="stat-icon" style="background: rgba(239,68,68,0.15); color: var(--priority-critical);">⚠️</div>
                <div class="stat-value">${overdue}</div>
                <div class="stat-label">Overdue</div>
                <div class="stat-trend ${overdue > 0 ? 'down' : 'up'}">${overdue > 0 ? 'Needs attention' : 'On track'}</div>
            </div>
        </div>
        <div class="dashboard-grid">
            <div class="card stagger-in" style="animation-delay: 0.2s">
                <div class="card-header">
                    <h3 class="card-title">Recent Activity</h3>
                </div>
                ${renderActivityFeed(state)}
            </div>
            <div style="display:flex;flex-direction:column;gap:20px;">
                <div class="card stagger-in" style="animation-delay: 0.25s">
                    <div class="card-header">
                        <h3 class="card-title">Team</h3>
                        <a href="#" class="btn-link" onclick="Store.dispatch('SET_VIEW','agents');return false;">View all</a>
                    </div>
                    ${renderTeamMini(state)}
                </div>
                <div class="card stagger-in" style="animation-delay: 0.3s">
                    <div class="card-header">
                        <h3 class="card-title">Upcoming Deadlines</h3>
                    </div>
                    ${renderDeadlines(state)}
                </div>
            </div>
        </div>
    `;
}

function renderActivityFeed(state) {
    const activities = [
        { agent: 'designer', text: '<strong>Taylor Park</strong> completed wireframes for all pages', time: '10 min ago' },
        { agent: 'backend', text: '<strong>Casey Chen</strong> pushed CMS backend updates', time: '25 min ago' },
        { agent: 'architect', text: '<strong>Sam Rivera</strong> submitted API spec for review', time: '1 hour ago' },
        { agent: 'frontend', text: '<strong>Riley Kim</strong> started design system implementation', time: '2 hours ago' },
        { agent: 'pm', text: '<strong>Alex Morgan</strong> updated sprint milestones', time: '3 hours ago' },
        { agent: 'tester', text: '<strong>Morgan Davis</strong> created E2E test plan', time: '5 hours ago' }
    ];
    return activities.map(a => {
        const agent = getAgentById(a.agent);
        return `<div class="activity-item">
            <div class="activity-avatar" style="background:${agent.color}20;border:1px solid ${agent.color}40;">${agent.emoji}</div>
            <div class="activity-content">
                <div class="activity-text">${a.text}</div>
                <div class="activity-time">${a.time}</div>
            </div>
        </div>`;
    }).join('');
}

function renderTeamMini(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    return '<div class="team-mini-grid">' + AGENTS.map(a => {
        const count = tasks.filter(t => t.assignee === a.id && t.status !== 'done').length;
        return `<div class="team-mini-item" onclick="Store.dispatch('SET_VIEW','agents')">
            <div class="team-mini-avatar" style="background:${a.color}20;border:1px solid ${a.color}40;">${a.emoji}</div>
            <div class="team-mini-info">
                <div class="team-mini-name">${a.name}</div>
                <div class="team-mini-role">${a.role}</div>
            </div>
            <div class="team-mini-count">${count}</div>
        </div>`;
    }).join('') + '</div>';
}

function renderDeadlines(state) {
    const upcoming = state.tasks
        .filter(t => t.projectId === state.currentProject && t.dueDate && t.status !== 'done')
        .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
        .slice(0, 5);
    if (upcoming.length === 0) return '<div class="empty-state"><div class="empty-state-text">No upcoming deadlines</div></div>';
    return upcoming.map(t => `
        <div class="deadline-item">
            <div class="deadline-info">
                <div class="deadline-dot" style="background:${getPriorityColor(t.priority)}"></div>
                <div class="deadline-title">${t.title}</div>
            </div>
            <div class="deadline-date ${isOverdue(t.dueDate) ? 'overdue' : ''}">${formatDate(t.dueDate)}</div>
        </div>
    `).join('');
}

// ===== KANBAN BOARD VIEW =====
function renderBoard(state) {
    const tasks = getFilteredTasks(state);
    const columns = ['todo', 'inprogress', 'review', 'done'];
    const columnConfig = {
        todo: { label: 'To Do', color: 'var(--status-todo)' },
        inprogress: { label: 'In Progress', color: 'var(--status-inprogress)' },
        review: { label: 'In Review', color: 'var(--status-review)' },
        done: { label: 'Done', color: 'var(--status-done)' }
    };

    return `
        <div class="view-header">
            <h1 class="view-title">Kanban Board</h1>
            <p class="view-subtitle">Drag and drop tasks to update their status</p>
        </div>
        <div class="board-filters">
            <div class="filter-chip ${state.filters.assignee === '' ? 'active' : ''}" onclick="Store.dispatch('SET_FILTER',{assignee:''})">All Agents</div>
            ${AGENTS.map(a => `<div class="filter-chip ${state.filters.assignee === a.id ? 'active' : ''}" onclick="Store.dispatch('SET_FILTER',{assignee:'${a.id}'})">${a.emoji} ${a.name.split(' ')[0]}</div>`).join('')}
        </div>
        <div class="kanban-container">
            ${columns.map(col => {
        const colTasks = tasks.filter(t => t.status === col).sort((a, b) => a.order - b.order);
        const cfg = columnConfig[col];
        return `<div class="kanban-column" data-status="${col}">
                    <div class="column-header">
                        <div class="column-title-wrap">
                            <div class="column-dot" style="background:${cfg.color}"></div>
                            <span class="column-title">${cfg.label}</span>
                        </div>
                        <span class="column-count">${colTasks.length}</span>
                    </div>
                    <div class="column-body" data-status="${col}">
                        ${colTasks.map(t => renderTaskCard(t)).join('')}
                    </div>
                </div>`;
    }).join('')}
        </div>
    `;
}

function renderTaskCard(task) {
    const agent = getAgentById(task.assignee);
    const subtasks = Store.getState().subtasks.filter(s => s.taskId === task.id);
    const completedSub = subtasks.filter(s => s.completed).length;

    return `
        <div class="task-card" draggable="true" data-task-id="${task.id}" style="--card-priority:${getPriorityColor(task.priority)}">
            <div class="task-card-actions">
                <button class="task-action-btn" onclick="openTaskModal('${task.id}')" title="Edit">✏️</button>
                <button class="task-action-btn" onclick="deleteTask('${task.id}')" title="Delete">🗑️</button>
            </div>
            <div class="task-card-title">${task.title}</div>
            ${task.description ? `<div class="task-card-desc">${task.description}</div>` : ''}
            
            ${subtasks.length > 0 ? `
            <div class="task-subtasks" style="font-size:0.75rem;color:var(--text-secondary);margin:8px 0;display:flex;align-items:center;gap:4px;">
                <span style="font-family:monospace;">${completedSub}/${subtasks.length}</span>
                <div style="flex:1;height:4px;background:var(--bg-tertiary);border-radius:2px;overflow:hidden;">
                    <div style="width:${(completedSub / subtasks.length) * 100}%;height:100%;background:var(--accent-pm);"></div>
                </div>
            </div>` : ''}

            <div class="task-card-footer">
                <div class="task-card-meta">
                    ${agent ? `<div class="task-card-assignee" style="background:${agent.color}20;border:1px solid ${agent.color}40;" title="${agent.name}">${agent.emoji}</div>` : ''}
                    ${task.dueDate ? `<div class="task-card-due ${isOverdue(task.dueDate) && task.status !== 'done' ? 'overdue' : ''}">${formatDate(task.dueDate)}</div>` : ''}
                </div>
                <div class="task-card-tags">
                    ${(task.tags || []).slice(0, 2).map(t => `<span class="task-tag">${t}</span>`).join('')}
                </div>
            </div>
        </div>
    `;
}

function getFilteredTasks(state) {
    let tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    if (state.filters.assignee) tasks = tasks.filter(t => t.assignee === state.filters.assignee);
    if (state.filters.search) {
        const q = state.filters.search.toLowerCase();
        tasks = tasks.filter(t => t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q));
    }
    return tasks;
}

function deleteTask(id) {
    if (confirm('Delete this task?')) Store.dispatch('DELETE_TASK', id);
}

// ===== DRAG AND DROP =====
function setupDragAndDrop() {
    const cards = $$('.task-card');
    const columns = $$('.column-body');

    cards.forEach(card => {
        card.addEventListener('dragstart', (e) => {
            card.classList.add('dragging');
            e.dataTransfer.setData('text/plain', card.dataset.taskId);
            e.dataTransfer.effectAllowed = 'move';
        });
        card.addEventListener('dragend', () => card.classList.remove('dragging'));
    });

    columns.forEach(col => {
        col.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; col.classList.add('drag-over'); });
        col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
        col.addEventListener('drop', (e) => {
            e.preventDefault(); col.classList.remove('drag-over');
            const taskId = e.dataTransfer.getData('text/plain');
            const newStatus = col.dataset.status;
            if (taskId && newStatus) Store.dispatch('MOVE_TASK', { id: taskId, status: newStatus });
        });
    });
}

// ===== AGENTS VIEW =====
function renderAgents(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    return `
        <div class="view-header">
            <h1 class="view-title">Team Agents</h1>
            <p class="view-subtitle">Your development team and their current assignments</p>
        </div>
        <div class="agents-grid">
            ${AGENTS.map((a, i) => {
        const agentTasks = tasks.filter(t => t.assignee === a.id);
        const activeTasks = agentTasks.filter(t => t.status !== 'done').length;
        const doneTasks = agentTasks.filter(t => t.status === 'done').length;
        const workload = agentTasks.length > 0 ? Math.round((activeTasks / Math.max(agentTasks.length, 5)) * 100) : 0;
        return `<div class="agent-card stagger-in" style="--agent-color:${a.color}; animation-delay:${i * 0.05}s">
                    <div class="agent-card-header">
                        <div class="agent-avatar-lg">${a.emoji}</div>
                        <div class="agent-name">${a.name}</div>
                        <div class="agent-role">${a.role}</div>
                    </div>
                    <div class="agent-card-body">
                        <div class="agent-desc">${a.description}</div>
                        <div class="agent-skills">
                            ${a.skills.map(s => `<span class="skill-pill" style="color:${a.color};border-color:${a.color}40;background:${a.color}10">${s}</span>`).join('')}
                        </div>
                        <div style="display:flex;gap:16px;margin-bottom:12px;font-size:0.8125rem;">
                            <span style="color:var(--text-tertiary)">Active: <strong style="color:var(--text-primary)">${activeTasks}</strong></span>
                            <span style="color:var(--text-tertiary)">Done: <strong style="color:var(--status-done)">${doneTasks}</strong></span>
                        </div>
                        <div class="agent-workload">
                            <div class="workload-bar-bg">
                                <div class="workload-bar" style="width:${workload}%;background:${a.color}"></div>
                            </div>
                            <span class="workload-label">${workload}%</span>
                        </div>
                    </div>
                </div>`;
    }).join('')}
        </div>
    `;
}

// ===== TIMELINE VIEW =====
function renderTimeline(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject && t.dueDate).sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    const dates = [];
    const today = new Date();
    for (let i = -7; i < 21; i++) {
        const d = new Date(today); d.setDate(d.getDate() + i);
        dates.push(d);
    }
    const startDate = dates[0];
    const endDate = dates[dates.length - 1];
    const totalDays = (endDate - startDate) / (1000 * 60 * 60 * 24);

    return `
        <div class="view-header">
            <h1 class="view-title">Timeline</h1>
            <p class="view-subtitle">Visual timeline of task deadlines and progress</p>
        </div>
        <div class="card">
            <div class="timeline-container">
                <div class="timeline-header">
                    <div class="timeline-label-col">Task</div>
                    <div class="timeline-dates">
                        ${dates.filter((_, i) => i % 2 === 0).map(d => `<div class="timeline-date">${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>`).join('')}
                    </div>
                </div>
                ${tasks.map(t => {
        const agent = getAgentById(t.assignee);
        const due = new Date(t.dueDate);
        const created = new Date(t.createdAt);
        const startPos = Math.max(0, ((created - startDate) / (1000 * 60 * 60 * 24)) / totalDays * 100);
        const endPos = Math.min(100, ((due - startDate) / (1000 * 60 * 60 * 24)) / totalDays * 100);
        const width = Math.max(5, endPos - startPos);
        const barColor = agent ? agent.color : 'var(--accent-pm)';
        const opacity = t.status === 'done' ? '0.5' : '1';
        return `<div class="timeline-row" style="opacity:${opacity}">
                        <div class="timeline-task-label">${agent ? agent.emoji : '📋'} ${t.title.length > 25 ? t.title.slice(0, 25) + '...' : t.title}</div>
                        <div class="timeline-bar-area">
                            <div class="timeline-bar" style="left:${startPos}%;width:${width}%;background:${barColor}">${getStatusLabel(t.status)}</div>
                        </div>
                    </div>`;
    }).join('')}
            </div>
        </div>
    `;
}

// ===== WORKLOAD VIEW =====
function renderWorkload(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    return `
        <div class="view-header">
            <h1 class="view-title">Workload</h1>
            <p class="view-subtitle">Task distribution across team agents</p>
        </div>
        <div class="workload-grid">
            ${AGENTS.map(a => {
        const agentTasks = tasks.filter(t => t.assignee === a.id);
        return `<div class="workload-card">
                    <div class="workload-agent">
                        <div class="team-mini-avatar" style="background:${a.color}20;border:1px solid ${a.color}40;">${a.emoji}</div>
                        <div>
                            <div class="team-mini-name">${a.name}</div>
                            <div class="team-mini-role">${a.role}</div>
                        </div>
                        <div class="team-mini-count" style="margin-left:auto">${agentTasks.length}</div>
                    </div>
                    <div class="workload-tasks">
                        ${agentTasks.length === 0 ? '<div class="empty-state" style="padding:12px"><div class="empty-state-text">No tasks assigned</div></div>' :
                agentTasks.map(t => `<div class="workload-task-item">
                            <div class="workload-task-status" style="background:${getStatusColor(t.status)}"></div>
                            <span style="flex:1">${t.title.length > 30 ? t.title.slice(0, 30) + '...' : t.title}</span>
                            <span class="task-tag">${getStatusLabel(t.status)}</span>
                        </div>`).join('')}
                    </div>
                </div>`;
    }).join('')}
        </div>
    `;
}

// ===== BACKLOG VIEW =====
function renderBacklog(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject && !t.sprintId);

    return `
        <div class="view-header">
            <h1 class="view-title">Backlog</h1>
            <p class="view-subtitle">Prioritize work for future sprints</p>
        </div>
        
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Backlog Items (${tasks.length})</h3>
                <button class="btn btn-primary" onclick="openTaskModal(null)">+ Add Item</button>
            </div>
            <div class="task-list">
                ${tasks.length === 0 ? '<div class="empty-state">No backlog items</div>' : tasks.map(t => renderBacklogItem(t)).join('')}
            </div>
        </div>
    `;
}

function renderBacklogItem(task) {
    const priorityColor = getPriorityColor(task.priority);
    const typeIcon = getTaskTypeIcon(task.type);

    return `
        <div class="task-list-item" onclick="openTaskModal('${task.id}')" style="display:flex;align-items:center;gap:12px;padding:12px;border-bottom:1px solid var(--border);cursor:pointer;transition:background 0.2s;">
            <div style="width:4px;height:24px;border-radius:2px;background:${priorityColor}"></div>
            <div style="font-size:1.2rem;" title="${task.type || 'Task'}">${typeIcon}</div>
            <div style="flex:1;">
                <div style="font-weight:500;color:var(--text-primary);">${task.title}</div>
                <div style="font-size:0.8rem;color:var(--text-tertiary);">#${task.listOrder || 0} • ${task.status}</div>
            </div>
            <div style="display:flex;gap:8px;">
                ${(task.tags || []).slice(0, 2).map(t => `<span class="task-tag">${t}</span>`).join('')}
            </div>
        </div>
    `;
}

function getTaskTypeIcon(type) {
    switch (type) {
        case 'Bug': return '🐛';
        case 'User Story': return '📖';
        case 'Feature': return '🚀';
        case 'Epic': return '👑';
        default: return '📋';
    }
}

// ===== SPRINTS VIEW =====
function renderSprints(state) {
    const sprints = state.sprints.filter(s => s.projectId === state.currentProject).sort((a, b) => new Date(b.startDate) - new Date(a.startDate));

    return `
        <div class="view-header">
            <h1 class="view-title">Sprints</h1>
            <p class="view-subtitle">Manage iteration cycles</p>
            <button class="btn btn-primary" onclick="createSprint()">+ New Sprint</button>
        </div>
        
        <div class="sprints-grid" style="display:grid;gap:20px;">
            ${sprints.length === 0 ? '<div class="empty-state">No sprints found</div>' : sprints.map(s => renderSprintCard(s, state)).join('')}
        </div>
    `;
}

function renderSprintCard(sprint, state) {
    const tasks = state.tasks.filter(t => t.sprintId === sprint.id);
    const total = tasks.length;
    const done = tasks.filter(t => t.status === 'done').length;
    const progress = total > 0 ? Math.round((done / total) * 100) : 0;

    return `
        <div class="card sprint-card">
            <div class="card-header">
                <div>
                    <h3 class="card-title">${sprint.name}</h3>
                    <div style="font-size:0.8rem;color:var(--text-tertiary);">${formatDate(sprint.startDate)} - ${formatDate(sprint.endDate)} • <span style="text-transform:capitalize;color:var(--accent-pm);">${sprint.status}</span></div>
                </div>
                <div style="text-align:right;">
                    <div style="font-size:1.5rem;font-weight:700;">${progress}%</div>
                    <div style="font-size:0.8rem;color:var(--text-tertiary);">${done}/${total} tasks</div>
                </div>
            </div>
            <div style="height:6px;background:var(--bg-tertiary);border-radius:3px;margin-top:12px;overflow:hidden;">
                <div style="width:${progress}%;height:100%;background:var(--accent-pm);"></div>
            </div>
        </div>
    `;
}

window.createSprint = () => {
    const name = prompt('Sprint Name (e.g. Sprint 1):');
    if (!name) return;
    const startDate = prompt('Start Date (YYYY-MM-DD):', new Date().toISOString().split('T')[0]);
    const endDate = prompt('End Date (YYYY-MM-DD):', new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);

    Store.dispatch('ADD_SPRINT', {
        id: generateId(),
        name,
        startDate,
        endDate,
        status: 'future',
        projectId: Store.getState().currentProject,
        createdAt: new Date().toISOString()
    });
};

// ===== PROJECTS VIEW =====
function renderProjects(state) {
    return `
        <div class="view-header" style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
                <h1 class="view-title">Projects</h1>
                <p class="view-subtitle">Manage and switch between your projects</p>
            </div>
            <button class="btn btn-primary" onclick="createNewProject()">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                New Project
            </button>
        </div>
        <div class="projects-grid">
            ${state.projects.map(p => {
        const tasks = state.tasks.filter(t => t.projectId === p.id);
        const done = tasks.filter(t => t.status === 'done').length;
        const pct = tasks.length > 0 ? Math.round((done / tasks.length) * 100) : 0;
        return `<div class="project-card ${p.id === state.currentProject ? 'active' : ''}" onclick="Store.dispatch('SET_PROJECT','${p.id}');Store.dispatch('SET_VIEW','dashboard')">
                    <div class="project-card-name">${p.name}</div>
                    <div class="project-card-desc">${p.description}</div>
                    <div class="project-card-stats">
                        <div class="project-stat">Tasks: <strong>${tasks.length}</strong></div>
                        <div class="project-stat">Done: <strong>${done}</strong></div>
                        <div class="project-stat">Active: <strong>${tasks.filter(t => t.status === 'inprogress').length}</strong></div>
                    </div>
                    <div class="project-progress">
                        <div class="project-progress-bar"><div class="project-progress-fill" style="width:${pct}%"></div></div>
                        <span class="project-progress-pct">${pct}%</span>
                    </div>
                </div>`;
    }).join('')}
        </div>
    `;
}

function createNewProject() {
    const name = prompt('Project name:');
    if (!name) return;
    const desc = prompt('Description (optional):') || '';
    Store.dispatch('ADD_PROJECT', {
        id: generateId(), name, description: desc,
        createdAt: new Date().toISOString(),
        color: `hsl(${Math.random() * 360}, 70%, 60%)`
    });
}

// ===== SETTINGS VIEW =====
function renderSettings() {
    return `
        <div class="view-header">
            <h1 class="view-title">Settings</h1>
            <p class="view-subtitle">Configure your workspace preferences</p>
        </div>
        <div class="card">
            <div class="settings-section">
                <div class="settings-title">Data Management</div>
                <div class="settings-row">
                    <div>
                        <div class="settings-label">Export Data</div>
                        <div class="settings-desc">Download all your tasks and projects as JSON</div>
                    </div>
                    <button class="btn btn-ghost" onclick="exportData()">Export</button>
                </div>
                <div class="settings-row">
                    <div>
                        <div class="settings-label">Reset All Data</div>
                        <div class="settings-desc">Reset to default seed data (cannot be undone)</div>
                    </div>
                    <button class="btn btn-ghost" style="color:var(--priority-critical);border-color:var(--priority-critical)" onclick="resetData()">Reset</button>
                </div>
            </div>
            <div class="settings-section">
                <div class="settings-title">About</div>
                <div class="settings-row">
                    <div>
                        <div class="settings-label">AgentFlow Task Manager</div>
                        <div class="settings-desc">Built with ❤️ by Claude Team Agents — PM, Analyst, Architect, Designer, Frontend Dev, Backend Dev, QA Tester</div>
                    </div>
                    <span style="color:var(--text-tertiary);font-size:0.8125rem">v1.0.0</span>
                </div>
            </div>
        </div>
    `;
}

function exportData() {
    const state = Store.getState();
    const data = { projects: state.projects, tasks: state.tasks, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'agentflow-export.json'; a.click();
    URL.revokeObjectURL(url);
}

function resetData() {
    if (confirm('Reset all data to defaults? This cannot be undone.')) {
        localStorage.removeItem('agentflow_tasks');
        localStorage.removeItem('agentflow_projects');
        localStorage.removeItem('agentflow_notifications');
        location.reload();
    }
}

// ===== CONTENT EVENT DELEGATION =====
function attachContentListeners() {
    // Re-setup drag and drop if on board view
    if (Store.getState().currentView === 'board') setupDragAndDrop();
}
