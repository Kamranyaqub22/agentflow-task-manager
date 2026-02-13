/* ==========================================
   AgentFlow Application — by Frontend Developer Agent
   ========================================== */

// ===== STATE STORE (Architect pattern) =====
const API_URL = '/api'; // Relative path since frontend is served by backend

const Store = {
    _state: {
        user: null,
        token: localStorage.getItem('agentflow_token') || null,
        tasks: [],
        subtasks: [],
        sprints: [],
        agents: [],
        projects: [],
        notifications: [],
        comments: [],
        links: [],
        queries: [],
        history: [],
        templates: [],
        currentView: 'dashboard',
        currentProject: 'proj-1',
        filters: { assignee: '', priority: '', search: '' },
        boards: [],
        currentBoard: null,
        selectedTasks: [],
        theme: localStorage.getItem('agentflow_theme') || 'dark'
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
                this._state.sprints = payload.sprints || [];
                this._state.agents = payload.agents || [];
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
                const proj = this._state.projects.find(p => p.id === payload);
                if (proj) {
                    $('.sidebar-project .project-mini-name').textContent = proj.name;
                    $('.breadcrumb-project').textContent = proj.name;
                }
                break;
            case 'INIT_BOARDS':
                this._state.boards = payload;
                if (payload.length > 0 && !this._state.currentBoard) {
                    this._state.currentBoard = payload.find(b => b.isDefault) || payload[0];
                }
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
            case 'DELETE_SPRINT':
                this._state.sprints = this._state.sprints.filter(s => s.id !== payload);
                this._apiCall(`/sprints/${payload}`, 'DELETE');
                break;
            case 'ADD_AGENT':
                this._state.agents.push(payload);
                this._apiCall('/agents', 'POST', payload);
                break;
            case 'DELETE_AGENT':
                this._state.agents = this._state.agents.filter(a => a.id !== payload);
                this._apiCall(`/agents/${payload}`, 'DELETE');
                break;
            // BOARDS
            case 'ADD_BOARD':
                this._state.boards.push(payload);
                this._state.currentBoard = payload;
                this._apiCall('/boards', 'POST', payload);
                break;
            case 'UPDATE_BOARD':
                this._state.boards = this._state.boards.map(b => b.id === payload.id ? { ...b, ...payload } : b);
                if (this._state.currentBoard && this._state.currentBoard.id === payload.id) {
                    this._state.currentBoard = { ...this._state.currentBoard, ...payload };
                }
                this._apiCall(`/boards/${payload.id}`, 'PUT', payload);
                break;
            case 'SET_CURRENT_BOARD': {
                const bd = this._state.boards.find(b => b.id === payload);
                if (bd) this._state.currentBoard = bd;
                break;
            }
            // COMMENTS
            case 'ADD_COMMENT':
                this._state.comments.push(payload);
                this._apiCall('/comments', 'POST', payload);
                break;
            case 'DELETE_COMMENT':
                this._state.comments = this._state.comments.filter(c => c.id !== payload);
                this._apiCall(`/comments/${payload}`, 'DELETE');
                break;
            // WORK ITEM LINKS
            case 'ADD_LINK':
                this._state.links.push(payload);
                this._apiCall('/links', 'POST', payload);
                break;
            case 'DELETE_LINK':
                this._state.links = this._state.links.filter(l => l.id !== payload);
                this._apiCall(`/links/${payload}`, 'DELETE');
                break;
            // SAVED QUERIES
            case 'ADD_QUERY':
                this._state.queries.push(payload);
                this._apiCall('/queries', 'POST', payload);
                break;
            case 'DELETE_QUERY':
                this._state.queries = this._state.queries.filter(q => q.id !== payload);
                this._apiCall(`/queries/${payload}`, 'DELETE');
                break;
            case 'LOAD_QUERY':
                this._state.filters = { ...payload };
                this._state.currentView = 'backlog';
                break;
            // TASK HISTORY
            case 'ADD_HISTORY':
                this._state.history.unshift(payload);
                this._apiCall('/history', 'POST', payload);
                break;
            // TEMPLATES
            case 'ADD_TEMPLATE':
                this._state.templates.push(payload);
                this._apiCall('/templates', 'POST', payload);
                break;
            case 'DELETE_TEMPLATE':
                this._state.templates = this._state.templates.filter(t => t.id !== payload);
                this._apiCall(`/templates/${payload}`, 'DELETE');
                break;
            // BULK
            case 'TOGGLE_SELECT_TASK':
                if (this._state.selectedTasks.includes(payload)) {
                    this._state.selectedTasks = this._state.selectedTasks.filter(id => id !== payload);
                } else {
                    this._state.selectedTasks.push(payload);
                }
                break;
            case 'SELECT_ALL_TASKS':
                this._state.selectedTasks = payload;
                break;
            case 'CLEAR_SELECTION':
                this._state.selectedTasks = [];
                break;
            case 'BULK_UPDATE': {
                const { taskIds, changes } = payload;
                this._state.tasks = this._state.tasks.map(t =>
                    taskIds.includes(t.id) ? { ...t, ...changes, updatedAt: new Date().toISOString() } : t
                );
                taskIds.forEach(id => this._apiCall(`/tasks/${id}`, 'PUT', { ...changes, updatedAt: new Date().toISOString() }));
                this._state.selectedTasks = [];
                break;
            }
            case 'BULK_DELETE': {
                this._state.tasks = this._state.tasks.filter(t => !payload.includes(t.id));
                payload.forEach(id => this._apiCall(`/tasks/${id}`, 'DELETE'));
                this._state.selectedTasks = [];
                break;
            }
            // THEME
            case 'SET_THEME':
                this._state.theme = payload;
                localStorage.setItem('agentflow_theme', payload);
                document.documentElement.setAttribute('data-theme', payload);
                break;
        }

        this._notify();
    },

    async _apiCall(endpoint, method = 'GET', body = null) {
        // Auth Guard: Skip if no token (except for auth routes)
        if (!this._state.token && !endpoint.includes('/auth/')) return;

        // If getting agents and we haven't fetched them yet, we might return empty if called too early
        // But Store.agents should be populated on INIT_DATA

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

            const [tasks, subtasks, sprints, agents, projects, notifications, boards, comments, links, queries, history, templates] = await Promise.all([
                this._apiCall('/tasks'),
                this._apiCall('/subtasks'),
                this._apiCall(`/sprints?projectId=${this._state.currentProject}`),
                this._apiCall('/agents'),
                this._apiCall('/projects'),
                this._apiCall('/notifications'),
                this._apiCall(`/boards?projectId=${this._state.currentProject}`),
                this._apiCall('/comments'),
                this._apiCall('/links'),
                this._apiCall(`/queries?projectId=${this._state.currentProject}`),
                this._apiCall('/history'),
                this._apiCall(`/templates?projectId=${this._state.currentProject}`)
            ]);

            this.dispatch('INIT_DATA', {
                tasks: tasks || [],
                subtasks: subtasks || [],
                sprints: sprints || [],
                agents: agents || [],
                projects: projects || [],
                notifications: notifications || []
            });
            this.dispatch('INIT_BOARDS', boards || []);
            this._state.comments = comments || [];
            this._state.links = links || [];
            this._state.queries = queries || [];
            this._state.history = history || [];
            this._state.templates = templates || [];
            // Apply saved theme
            document.documentElement.setAttribute('data-theme', this._state.theme);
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
            showConfirm('Log out?', () => Store.dispatch('LOGOUT'));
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

    // Agent Modal
    $('#agent-modal-close').addEventListener('click', closeAgentModal);
    $('#agent-cancel').addEventListener('click', closeAgentModal);
    $('#agent-modal').addEventListener('click', (e) => {
        if (e.target === $('#agent-modal')) closeAgentModal();
    });
    $('#agent-form').addEventListener('submit', handleAgentSubmit);

    // Confirm Modal Listeners
    $('#confirm-cancel').addEventListener('click', () => $('#confirm-modal').style.display = 'none');
    $('#confirm-ok').addEventListener('click', () => {
        if (window._confirmCallback) window._confirmCallback();
        $('#confirm-modal').style.display = 'none';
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
            $('#task-form button[type="submit"]').textContent = 'Update Task';

            // Subtasks
            subtaskGroup.style.display = 'block';
            renderModalSubtasks(editingTaskId);
        }
    } else {
        $('#task-form').reset();
        $('#task-form').reset();
        $('.modal-header h2').textContent = 'Create New Task';
        $('#task-form button[type="submit"]').textContent = 'Create Task';
        subtaskGroup.style.display = 'none'; // distinct creation flow
        $('#subtasks-list').innerHTML = '';
    }

    // Populate Sprints Dropdown
    const sprintSelect = $('#task-sprint');
    const sprints = Store.getState().sprints.filter(s => s.projectId === Store.getState().currentProject);
    sprintSelect.innerHTML = '<option value="">No Sprint (Backlog)</option>' +
        sprints.map(s => `<option value="${s.id}">${s.name} (${s.status})</option>`).join('');

    // Populate Assignee Dropdown Dynamically
    const assigneeSelect = $('#task-assignee');
    const agents = Store.getState().agents;
    assigneeSelect.innerHTML = '<option value="">Select agent...</option>' +
        agents.map(a => `<option value="${a.id}">${a.emoji} ${a.name} (${a.role})</option>`).join('');

    if (editingTaskId) {
        const t = Store.getState().tasks.find(t => t.id === editingTaskId);
        if (t) {
            if (t.sprintId) sprintSelect.value = t.sprintId;
            if (t.assignee) assigneeSelect.value = t.assignee;
        }
    }

    modal.style.display = 'flex';

    // Render extra tabs (comments, links, history) if editing
    if (editingTaskId) {
        setTimeout(() => renderTaskModalTabs(editingTaskId), 10);
    }
}

function renderModalSubtasks(taskId) {
    const subtasks = Store.getState().subtasks.filter(s => s.taskId === taskId);
    const list = $('#subtasks-list');
    list.innerHTML = subtasks.map(s => `
        <div class="subtask-item" style="display:flex;align-items:center;gap:8px;background:var(--bg-tertiary);padding:8px;border-radius:var(--radius-md);">
            <input type="checkbox" ${s.completed ? 'checked' : ''} onchange="toggleSubtask('${s.id}', this.checked)">
            <span style="flex:1;color:var(--text-primary);text-decoration:${s.completed ? 'line-through' : 'none'};opacity:${s.completed ? 0.7 : 1}">${s.title}</span>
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
    const span = $(`input[onchange="toggleSubtask('${id}', this.checked)"]`).nextElementSibling;
    if (span) {
        span.style.textDecoration = checked ? 'line-through' : 'none';
        span.style.opacity = checked ? '0.7' : '1';
    }
};

window.deleteSubtask = (id) => {
    showConfirm('Delete subtask?', () => {
        Store.dispatch('DELETE_SUBTASK', id);
        setTimeout(() => renderModalSubtasks(editingTaskId), 50);
    });
};

function showConfirm(msg, callback) {
    $('#confirm-message').textContent = msg;
    $('#confirm-modal').style.display = 'flex';
    window._confirmCallback = callback;
}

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
        // Record history for changed fields
        const oldTask = Store.getState().tasks.find(t => t.id === editingTaskId);
        if (oldTask) {
            const user = Store.getState().user;
            const fieldsToTrack = ['title', 'description', 'assignee', 'priority', 'dueDate', 'status', 'type', 'sprintId'];
            fieldsToTrack.forEach(field => {
                const oldVal = oldTask[field] || '';
                const newVal = taskData[field] || '';
                if (String(oldVal) !== String(newVal)) {
                    Store.dispatch('ADD_HISTORY', {
                        id: generateId(),
                        taskId: editingTaskId,
                        userId: user?.id || '',
                        username: user?.username || 'Unknown',
                        field,
                        oldValue: String(oldVal),
                        newValue: String(newVal),
                        createdAt: new Date().toISOString()
                    });
                }
            });
        }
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
            <div class="stat-card stagger-in" style="--card-accent: var(--accent-pm); animation-delay: 0s; cursor:pointer;" onclick="Store.dispatch('SET_VIEW','board');Store.dispatch('SET_FILTER',{assignee:'', search:''});">
                <div class="stat-icon" style="background: rgba(99,102,241,0.15); color: var(--accent-pm);">📋</div>
                <div class="stat-value">${total}</div>
                <div class="stat-label">Total Tasks</div>
                <div class="stat-trend up">↑ Active project</div>
            </div>
            <div class="stat-card stagger-in" style="--card-accent: var(--status-done); animation-delay: 0.05s; cursor:pointer;" onclick="Store.dispatch('SET_VIEW','board');Store.dispatch('SET_FILTER',{search:'status:done'});">
                <div class="stat-icon" style="background: rgba(34,197,94,0.15); color: var(--status-done);">✅</div>
                <div class="stat-value">${done}</div>
                <div class="stat-label">Completed</div>
                <div class="stat-trend up">${total > 0 ? Math.round((done / total) * 100) : 0}% done</div>
            </div>
            <div class="stat-card stagger-in" style="--card-accent: var(--status-inprogress); animation-delay: 0.1s; cursor:pointer;" onclick="Store.dispatch('SET_VIEW','board');Store.dispatch('SET_FILTER',{search:'status:inprogress'});">
                <div class="stat-icon" style="background: rgba(59,130,246,0.15); color: var(--status-inprogress);">🔄</div>
                <div class="stat-value">${inProgress}</div>
                <div class="stat-label">In Progress</div>
                <div class="stat-trend up">Active now</div>
            </div>
            <div class="stat-card stagger-in" style="--card-accent: var(--priority-critical); animation-delay: 0.15s; cursor:pointer;" onclick="Store.dispatch('SET_VIEW','timeline');">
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
        ${renderVelocityWidget(state)}
        ${renderTaskDistributionWidget(state)}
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
    return '<div class="team-mini-grid">' + state.agents.map(a => {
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
        <div class="deadline-item" style="cursor:pointer;" onclick="openTaskModal('${t.id}')">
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
    const board = state.currentBoard;

    if (!board) return '<div class="empty-state">Loading board...</div>';

    const columns = board.columns; // [{id, label, color}]

    return `
        <div class="view-header" style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
                 <div style="display:flex;align-items:center;gap:8px;">
                    <select onchange="Store.dispatch('SET_CURRENT_BOARD', this.value)" style="font-size:1.75rem;font-weight:800;border:none;background:transparent;color:var(--text-primary);cursor:pointer;padding:0;margin:0;appearance:none;-webkit-appearance:none;">
                        ${state.boards.filter(b => b.projectId === state.currentProject).map(b => `<option value="${b.id}" ${b.id === board.id ? 'selected' : ''}>${b.name} ▾</option>`).join('')}
                    </select>
                 </div>
                <p class="view-subtitle">Drag and drop tasks to update status</p>
            </div>
            <div style="display:flex;gap:10px;">
                <button class="btn btn-ghost" onclick="addBoardColumn()">+ Column</button>
                <button class="btn btn-primary" onclick="createBoard()">+ New Board</button>
            </div>
        </div>
        <div class="board-filters">
            <div class="filter-chip ${state.filters.assignee === '' ? 'active' : ''}" onclick="Store.dispatch('SET_FILTER',{assignee:''})">All Agents</div>
            ${state.agents.map(a => `<div class="filter-chip ${state.filters.assignee === a.id ? 'active' : ''}" onclick="Store.dispatch('SET_FILTER',{assignee:'${state.filters.assignee === a.id ? '' : a.id}'})">${a.emoji} ${a.name.split(' ')[0]}</div>`).join('')}
            <div class="filter-chip ${state.filters.priority === 'high' ? 'active' : ''}" onclick="Store.dispatch('SET_FILTER',{priority:'${state.filters.priority === 'high' ? '' : 'high'}'})">🔥 High Priority</div>
            <input type="text" placeholder="Search..." class="search-input" style="width:150px;font-size:0.75rem;border-bottom:1px solid var(--border);padding:4px;" oninput="Store.dispatch('SET_FILTER',{search:this.value})">
        </div>
        <div class="kanban-container">
            ${columns.map(col => {
        const colTasks = tasks.filter(t => t.status === col.id).sort((a, b) => (a.listOrder || 0) - (b.listOrder || 0));
        return `<div class="kanban-column" data-status="${col.id}" ondragover="event.preventDefault();this.querySelector('.column-body').classList.add('drag-over')" ondragleave="this.querySelector('.column-body').classList.remove('drag-over')" ondrop="handleDrop(event, '${col.id}')">
                    <div class="column-header">
                        <div class="column-title-wrap">
                            <div class="column-dot" style="background:${col.color}"></div>
                            <span class="column-title">${col.label}</span>
                        </div>
                        <span class="column-count">${colTasks.length}</span>
                    </div>
                    <div class="column-body" data-status="${col.id}">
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
        <div class="task-card" draggable="true" data-task-id="${task.id}" style="--card-priority:${getPriorityColor(task.priority)}" onclick="openTaskModal('${task.id}')">
            <div class="task-card-actions">
                <button class="task-action-btn" title="Edit">✏️</button>
                <button class="task-action-btn" onclick="event.stopPropagation();deleteTask('${task.id}')" title="Delete">🗑️</button>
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
                    ${agent ? `<div class="task-card-assignee" style="background:${agent.color}20;border:1px solid ${agent.color}40;padding-right:8px;display:flex;align-items:center;gap:4px;" title="${agent.name}">
                        ${agent.emoji} <span style="font-size:0.75rem;">${agent.name.split(' ')[0]}</span>
                    </div>` : ''}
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
        if (q.startsWith('status:')) {
            const status = q.split(':')[1];
            tasks = tasks.filter(t => t.status === status);
        } else {
            tasks = tasks.filter(t => t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q));
        }
    }
    return tasks;
}

function deleteTask(id) {
    showConfirm('Delete this task?', () => Store.dispatch('DELETE_TASK', id));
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

window.handleDrop = (event, newStatus) => {
    event.preventDefault();
    const col = event.currentTarget.querySelector('.column-body') || event.currentTarget;
    col.classList.remove('drag-over');
    const taskId = event.dataTransfer.getData('text/plain');
    if (taskId && newStatus) {
        // Record history
        const task = Store.getState().tasks.find(t => t.id === taskId);
        const user = Store.getState().user;
        if (task && task.status !== newStatus) {
            Store.dispatch('ADD_HISTORY', {
                id: generateId(),
                taskId,
                userId: user?.id || '',
                username: user?.username || 'System',
                field: 'status',
                oldValue: task.status,
                newValue: newStatus,
                createdAt: new Date().toISOString()
            });
        }
        Store.dispatch('MOVE_TASK', { id: taskId, status: newStatus });
    }
};

// ===== AGENTS VIEW =====
function renderAgents(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    return `
        <div class="view-header">
            <h1 class="view-title">Team Agents</h1>
            <p class="view-subtitle">Your development team and their current assignments</p>
            <button class="btn btn-primary" onclick="openAgentModal()">+ New Agent</button>
        </div>
        <div class="agents-grid">
            ${state.agents.map((a, i) => {
        const agentTasks = tasks.filter(t => t.assignee === a.id);
        const activeTasks = agentTasks.filter(t => t.status !== 'done').length;
        const doneTasks = agentTasks.filter(t => t.status === 'done').length;
        const workload = agentTasks.length > 0 ? Math.round((activeTasks / Math.max(agentTasks.length, 5)) * 100) : 0;
        return `<div class="agent-card stagger-in" style="--agent-color:${a.color}; animation-delay:${i * 0.05}s; position:relative;">
                    <button onclick="deleteAgent('${a.id}')" style="position:absolute;top:10px;right:10px;background:none;border:none;color:var(--text-tertiary);cursor:pointer;" title="Remove Agent">✕</button>
                    <div class="agent-card-header">
                        <div class="agent-avatar-lg">${a.emoji}</div>
                        <div class="agent-name">${a.name}</div>
                        <div class="agent-role">${a.role}</div>
                    </div>
                    <div class="agent-card-body">
                        <div class="agent-desc">${a.description}</div>
                        <div class="agent-skills">
                            ${(Array.isArray(a.skills) ? a.skills : (a.skills || '').split(',')).map(s => `<span class="skill-pill" style="color:${a.color};border-color:${a.color}40;background:${a.color}10">${s.trim()}</span>`).join('')}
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

function openAgentModal() {
    $('#agent-form').reset();
    $('#agent-modal').style.display = 'flex';
}

function closeAgentModal() {
    $('#agent-modal').style.display = 'none';
}

function handleAgentSubmit(e) {
    e.preventDefault();
    const name = $('#agent-name').value.trim();
    const role = $('#agent-role').value.trim();
    const skills = $('#agent-skills').value.trim();

    if (name) {
        Store.dispatch('ADD_AGENT', {
            id: generateId(),
            name,
            role,
            emoji: '👤',
            color: `hsl(${Math.random() * 360}, 70%, 60%)`,
            skills: skills ? skills.split(',').map(s => s.trim()) : [],
            description: 'New team member'
        });
        closeAgentModal();
    }
}

window.deleteAgent = (id) => {
    showConfirm('Remove this agent from the team?', () => {
        Store.dispatch('DELETE_AGENT', id);
    });
};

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
            ${state.agents.map(a => {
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
    const allTasks = state.tasks.filter(t => t.projectId === state.currentProject);
    // Apply filters
    let tasks = allTasks.filter(t => !t.sprintId);
    if (state.filters.assignee) tasks = tasks.filter(t => t.assignee === state.filters.assignee);
    if (state.filters.priority) tasks = tasks.filter(t => t.priority === state.filters.priority);
    if (state.filters.search) tasks = tasks.filter(t => t.title.toLowerCase().includes(state.filters.search.toLowerCase()));

    const templates = state.templates.filter(t => t.projectId === state.currentProject);

    return `
        <div class="view-header" style="display:flex;justify-content:space-between;align-items:flex-start;">
            <div>
                <h1 class="view-title">Backlog</h1>
                <p class="view-subtitle">Prioritize work for future sprints</p>
            </div>
            <div style="display:flex;gap:8px;">
                <button class="btn btn-ghost" onclick="saveCurrentQuery()">💾 Save Query</button>
                <button class="btn btn-ghost" onclick="exportCSV()">📥 Export CSV</button>
                <button class="btn btn-primary" onclick="openTaskModal(null)">+ Add Item</button>
            </div>
        </div>
        ${renderSavedQueries(state)}
        ${renderBulkBar(state)}
        <div class="board-filters" style="margin-bottom:12px;">
            <div class="filter-chip ${state.filters.assignee === '' ? 'active' : ''}" onclick="Store.dispatch('SET_FILTER',{assignee:''})">All</div>
            ${state.agents.map(a => `<div class="filter-chip ${state.filters.assignee === a.id ? 'active' : ''}" onclick="Store.dispatch('SET_FILTER',{assignee:'${state.filters.assignee === a.id ? '' : a.id}'})"> ${a.emoji} ${a.name.split(' ')[0]}</div>`).join('')}
            <input type="text" id="search-input" placeholder="Search tasks..." class="search-input" style="width:150px;font-size:0.75rem;border-bottom:1px solid var(--border);padding:4px;" value="${state.filters.search || ''}" oninput="Store.dispatch('SET_FILTER',{search:this.value})">
        </div>
        ${templates.length > 0 ? `
            <div style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap;">
                <span style="font-size:0.75rem;color:var(--text-tertiary);align-self:center;">Templates:</span>
                ${templates.map(t => `<button class="btn btn-ghost" style="font-size:0.75rem;padding:4px 8px;" onclick="openTaskModal(null);setTimeout(()=>loadTemplate('${t.id}'),100)">${t.name}</button>`).join('')}
            </div>
        ` : ''}
        <div class="card">
            <div class="card-header">
                <h3 class="card-title">Backlog Items (${tasks.length})</h3>
                <div style="display:flex;gap:8px;">
                    <button class="btn btn-ghost" style="font-size:0.75rem;" onclick="Store.dispatch('SELECT_ALL_TASKS', ${JSON.stringify(tasks.map(t => t.id))})">Select All</button>
                </div>
            </div>
            <div class="task-list">
                ${tasks.length === 0 ? '<div class="empty-state">No backlog items matching filters</div>' : tasks.map(t => renderBacklogItem(t, state)).join('')}
            </div>
        </div>
    `;
}

function renderBacklogItem(task, state) {
    const priorityColor = getPriorityColor(task.priority);
    const typeIcon = getTaskTypeIcon(task.type);
    const isSelected = state && state.selectedTasks.includes(task.id);
    const agent = getAgentById(task.assignee);
    const linkCount = (state ? state.links : Store.getState().links).filter(l => l.sourceId === task.id || l.targetId === task.id).length;

    return `
        <div class="task-list-item" style="display:flex;align-items:center;gap:12px;padding:12px;border-bottom:1px solid var(--border);cursor:pointer;transition:background 0.2s;${isSelected ? 'background:rgba(99,102,241,0.1);' : ''}" onclick="openTaskModal('${task.id}')">
            <input type="checkbox" ${isSelected ? 'checked' : ''} onclick="event.stopPropagation();Store.dispatch('TOGGLE_SELECT_TASK','${task.id}')" style="cursor:pointer;">
            <div style="width:4px;height:24px;border-radius:2px;background:${priorityColor}"></div>
            <div style="font-size:1.2rem;" title="${task.type || 'Task'}">${typeIcon}</div>
            <div style="flex:1;">
                <div style="font-weight:500;color:var(--text-primary);">${task.title}</div>
                <div style="font-size:0.8rem;color:var(--text-tertiary);">#${task.listOrder || 0} • ${task.status}${agent ? ' • ' + agent.emoji + ' ' + agent.name.split(' ')[0] : ''}${linkCount > 0 ? ' • 🔗' + linkCount : ''}</div>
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
                    <div style="display:flex;gap:4px;justify-content:flex-end;margin-bottom:4px;">
                        <button class="btn-link" style="font-size:0.7rem;" onclick="deleteSprint('${sprint.id}')">Delete</button>
                    </div>
                    <div style="font-size:1.5rem;font-weight:700;">${progress}%</div>
                    <div style="font-size:0.8rem;color:var(--text-tertiary);">${done}/${total} tasks</div>
                </div>
            </div>
            <div style="height:6px;background:var(--bg-tertiary);border-radius:3px;margin-top:12px;overflow:hidden;">
                <div style="width:${progress}%;height:100%;background:var(--accent-pm);"></div>
            </div>
            ${renderBurndownChart(sprint.id)}
            ${renderCapacitySection(state, sprint.id)}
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

window.deleteSprint = (id) => {
    showConfirm('Delete this sprint?', () => {
        Store.dispatch('DELETE_SPRINT', id);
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

// ===== GLOBAL UTILS OVERRIDE =====
window.getAgentById = (id) => {
    return Store.getState().agents.find(a => a.id === id) || null;
};

window.createBoard = () => {
    const name = prompt("Board Name (e.g. Planning Board):");
    if (!name) return;
    Store.dispatch('ADD_BOARD', {
        id: generateId(),
        projectId: Store.getState().currentProject,
        name,
        columns: [
            { id: 'todo', label: 'To Do', color: 'var(--status-todo)' },
            { id: 'doing', label: 'Doing', color: 'var(--status-inprogress)' },
            { id: 'done', label: 'Done', color: 'var(--status-done)' }
        ],
        isDefault: 0,
        createdAt: new Date().toISOString()
    });
};

window.addBoardColumn = () => {
    const label = prompt("Column Name:");
    if (!label) return;
    const id = label.toLowerCase().replace(/\s+/g, '');
    const board = Store.getState().currentBoard;
    const newColumns = [...board.columns, { id, label, color: 'var(--text-tertiary)' }];
    Store.dispatch('UPDATE_BOARD', { id: board.id, columns: newColumns });
};

// ================================================================
// ===== FEATURE 1: COMMENTS / ACTIVITY FEED ON TASKS =====
// ================================================================
function renderTaskModalTabs(taskId) {
    const existing = document.getElementById('task-modal-tabs');
    if (existing) existing.remove();

    const container = document.createElement('div');
    container.id = 'task-modal-tabs';
    container.style.cssText = 'margin-top:20px;border-top:1px solid var(--border);padding-top:16px;';

    container.innerHTML = `
        <div style="display:flex;gap:0;border-bottom:1px solid var(--border);margin-bottom:16px;">
            <button class="tab-btn active" onclick="switchModalTab('comments','${taskId}')" data-tab="comments" style="padding:8px 16px;background:none;border:none;color:var(--text-primary);cursor:pointer;border-bottom:2px solid var(--accent-pm);font-weight:600;font-size:0.8125rem;">💬 Comments</button>
            <button class="tab-btn" onclick="switchModalTab('links','${taskId}')" data-tab="links" style="padding:8px 16px;background:none;border:none;color:var(--text-tertiary);cursor:pointer;border-bottom:2px solid transparent;font-size:0.8125rem;">🔗 Links</button>
            <button class="tab-btn" onclick="switchModalTab('history','${taskId}')" data-tab="history" style="padding:8px 16px;background:none;border:none;color:var(--text-tertiary);cursor:pointer;border-bottom:2px solid transparent;font-size:0.8125rem;">📜 History</button>
        </div>
        <div id="tab-content-comments">${renderCommentsTab(taskId)}</div>
        <div id="tab-content-links" style="display:none">${renderLinksTab(taskId)}</div>
        <div id="tab-content-history" style="display:none">${renderHistoryTab(taskId)}</div>
    `;

    const form = document.getElementById('task-form');
    form.appendChild(container);
}

window.switchModalTab = (tab, taskId) => {
    ['comments', 'links', 'history'].forEach(t => {
        const el = document.getElementById(`tab-content-${t}`);
        const btn = document.querySelector(`[data-tab="${t}"]`);
        if (el) el.style.display = t === tab ? 'block' : 'none';
        if (btn) {
            btn.style.color = t === tab ? 'var(--text-primary)' : 'var(--text-tertiary)';
            btn.style.borderBottom = t === tab ? '2px solid var(--accent-pm)' : '2px solid transparent';
            btn.style.fontWeight = t === tab ? '600' : '400';
        }
    });
};

function renderCommentsTab(taskId) {
    const comments = Store.getState().comments.filter(c => c.taskId === taskId);
    return `
        <div style="max-height:200px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
            ${comments.length === 0 ? '<div style="color:var(--text-tertiary);font-size:0.8125rem;text-align:center;padding:16px;">No comments yet. Start the conversation!</div>' :
            comments.map(c => `
                <div style="background:var(--bg-tertiary);padding:10px 12px;border-radius:var(--radius-md);border-left:3px solid var(--accent-pm);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                        <strong style="font-size:0.8125rem;color:var(--accent-pm);">@${c.username}</strong>
                        <div style="display:flex;align-items:center;gap:6px;">
                            <span style="font-size:0.7rem;color:var(--text-tertiary);">${timeAgo(c.createdAt)}</span>
                            <button onclick="Store.dispatch('DELETE_COMMENT','${c.id}');setTimeout(()=>renderTaskModalTabs('${taskId}'),50)" style="background:none;border:none;color:var(--text-tertiary);cursor:pointer;font-size:0.7rem;">✕</button>
                        </div>
                    </div>
                    <div style="font-size:0.8125rem;color:var(--text-secondary);line-height:1.5;">${c.text}</div>
                </div>
            `).join('')}
        </div>
        <div style="display:flex;gap:8px;">
            <input type="text" id="comment-input" placeholder="Add a comment..." style="flex:1;font-size:0.8125rem;" onkeydown="if(event.key==='Enter'){event.preventDefault();addComment('${taskId}')}">
            <button type="button" class="btn btn-primary" style="font-size:0.8125rem;padding:6px 14px;" onclick="addComment('${taskId}')">Send</button>
        </div>
    `;
}

window.addComment = (taskId) => {
    const input = document.getElementById('comment-input');
    const text = input.value.trim();
    if (!text) return;
    const user = Store.getState().user;
    Store.dispatch('ADD_COMMENT', {
        id: generateId(),
        taskId,
        userId: user?.id || '',
        username: user?.username || 'Anonymous',
        text,
        createdAt: new Date().toISOString()
    });
    input.value = '';
    setTimeout(() => renderTaskModalTabs(taskId), 50);
};

// ================================================================
// ===== FEATURE 2: WORK ITEM LINKS =====
// ================================================================
function renderLinksTab(taskId) {
    const state = Store.getState();
    const links = state.links.filter(l => l.sourceId === taskId || l.targetId === taskId);
    const linkTypes = ['parent', 'child', 'related', 'blocked-by', 'blocks', 'predecessor', 'successor'];

    return `
        <div style="max-height:200px;overflow-y:auto;display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
            ${links.length === 0 ? '<div style="color:var(--text-tertiary);font-size:0.8125rem;text-align:center;padding:16px;">No linked items</div>' :
            links.map(l => {
                const otherTaskId = l.sourceId === taskId ? l.targetId : l.sourceId;
                const otherTask = state.tasks.find(t => t.id === otherTaskId);
                const direction = l.sourceId === taskId ? l.linkType : reverseLink(l.linkType);
                return `
                    <div style="display:flex;align-items:center;gap:8px;background:var(--bg-tertiary);padding:8px 12px;border-radius:var(--radius-md);">
                        <span style="font-size:0.7rem;text-transform:uppercase;color:var(--accent-pm);font-weight:600;min-width:80px;">${direction}</span>
                        <span style="flex:1;font-size:0.8125rem;color:var(--text-primary);cursor:pointer;" onclick="closeTaskModal();setTimeout(()=>openTaskModal('${otherTaskId}'),100)">${otherTask ? otherTask.title : otherTaskId}</span>
                        <button onclick="Store.dispatch('DELETE_LINK','${l.id}');setTimeout(()=>renderTaskModalTabs('${taskId}'),50)" style="background:none;border:none;color:var(--text-tertiary);cursor:pointer;">✕</button>
                    </div>`;
            }).join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <select id="link-type" style="font-size:0.8125rem;min-width:100px;">
                ${linkTypes.map(lt => `<option value="${lt}">${lt}</option>`).join('')}
            </select>
            <select id="link-target" style="flex:1;font-size:0.8125rem;">
                ${state.tasks.filter(t => t.id !== taskId && t.projectId === state.currentProject).map(t => `<option value="${t.id}">${t.title}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-primary" style="font-size:0.8125rem;padding:6px 14px;" onclick="addLink('${taskId}')">Link</button>
        </div>
    `;
}

function reverseLink(type) {
    const map = { parent: 'child', child: 'parent', 'blocked-by': 'blocks', blocks: 'blocked-by', predecessor: 'successor', successor: 'predecessor', related: 'related' };
    return map[type] || type;
}

window.addLink = (taskId) => {
    const type = document.getElementById('link-type').value;
    const target = document.getElementById('link-target').value;
    if (!target) return;
    Store.dispatch('ADD_LINK', {
        id: generateId(),
        sourceId: taskId,
        targetId: target,
        linkType: type,
        createdAt: new Date().toISOString()
    });
    setTimeout(() => renderTaskModalTabs(taskId), 50);
};

// ================================================================
// ===== FEATURE 6: TASK HISTORY / AUDIT LOG =====
// ================================================================
function renderHistoryTab(taskId) {
    const history = Store.getState().history.filter(h => h.taskId === taskId);
    if (history.length === 0) return '<div style="color:var(--text-tertiary);font-size:0.8125rem;text-align:center;padding:16px;">No history recorded</div>';

    return `<div style="max-height:250px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">
        ${history.map(h => `
            <div style="display:flex;align-items:flex-start;gap:8px;padding:6px 0;border-bottom:1px solid var(--border);">
                <div style="width:6px;height:6px;border-radius:50%;background:var(--accent-pm);margin-top:6px;flex-shrink:0;"></div>
                <div style="flex:1;font-size:0.8rem;">
                    <strong style="color:var(--accent-pm);">@${h.username}</strong> changed <em style="color:var(--text-secondary);">${h.field}</em>
                    <span style="color:var(--text-tertiary);">from</span> <code style="background:var(--bg-tertiary);padding:1px 4px;border-radius:3px;font-size:0.75rem;color:var(--priority-critical);">${h.oldValue || '(empty)'}</code>
                    <span style="color:var(--text-tertiary);">→</span> <code style="background:var(--bg-tertiary);padding:1px 4px;border-radius:3px;font-size:0.75rem;color:var(--status-done);">${h.newValue || '(empty)'}</code>
                    <div style="font-size:0.7rem;color:var(--text-tertiary);margin-top:2px;">${timeAgo(h.createdAt)}</div>
                </div>
            </div>
        `).join('')}
    </div>`;
}

function timeAgo(dateStr) {
    const seconds = Math.floor((new Date() - new Date(dateStr)) / 1000);
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return Math.floor(seconds / 60) + 'm ago';
    if (seconds < 86400) return Math.floor(seconds / 3600) + 'h ago';
    return Math.floor(seconds / 86400) + 'd ago';
}

// ================================================================
// ===== FEATURE 3: SPRINT BURNDOWN CHART =====
// ================================================================
function renderBurndownChart(sprintId) {
    const state = Store.getState();
    const sprint = state.sprints.find(s => s.id === sprintId);
    if (!sprint) return '';

    const start = new Date(sprint.startDate);
    const end = new Date(sprint.endDate);
    const totalDays = Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
    const sprintTasks = state.tasks.filter(t => t.sprintId === sprintId);
    const totalPoints = sprintTasks.length;
    const completedTasks = sprintTasks.filter(t => t.status === 'done');

    // Build data points
    const now = new Date();
    const daysPassed = Math.min(totalDays, Math.ceil((now - start) / (1000 * 60 * 60 * 24)));

    const width = 400;
    const height = 180;
    const padding = 35;
    const chartW = width - padding * 2;
    const chartH = height - padding * 2;

    // Ideal line
    const idealPoints = [];
    for (let i = 0; i <= totalDays; i++) {
        const x = padding + (i / totalDays) * chartW;
        const y = padding + (i / totalDays) * chartH;
        idealPoints.push(`${x},${y}`);
    }

    // Actual burndown (simplified: remaining = total - done over time)
    const remainingNow = totalPoints - completedTasks.length;
    const actualPoints = [
        `${padding},${padding}`,
        `${padding + (daysPassed / totalDays) * chartW},${padding + ((totalPoints - remainingNow) / Math.max(1, totalPoints)) * chartH}`
    ];

    return `
        <div style="background:var(--bg-secondary);border:1px solid var(--border);border-radius:var(--radius-lg);padding:16px;margin-top:12px;">
            <h4 style="margin:0 0 12px;font-size:0.875rem;color:var(--text-primary);">📉 Sprint Burndown</h4>
            <svg viewBox="0 0 ${width} ${height}" style="width:100%;max-width:${width}px;">
                <defs>
                    <linearGradient id="burnGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="rgba(99,102,241,0.2)"/>
                        <stop offset="100%" stop-color="rgba(99,102,241,0)"/>
                    </linearGradient>
                </defs>
                <!-- Grid -->
                <line x1="${padding}" y1="${padding}" x2="${padding}" y2="${padding + chartH}" stroke="var(--border)" stroke-width="1"/>
                <line x1="${padding}" y1="${padding + chartH}" x2="${padding + chartW}" y2="${padding + chartH}" stroke="var(--border)" stroke-width="1"/>
                <!-- Labels -->
                <text x="${padding}" y="${padding - 8}" fill="var(--text-tertiary)" font-size="10">${totalPoints} tasks</text>
                <text x="${padding + chartW - 20}" y="${padding + chartH + 15}" fill="var(--text-tertiary)" font-size="10">Day ${totalDays}</text>
                <text x="${padding}" y="${padding + chartH + 15}" fill="var(--text-tertiary)" font-size="10">Day 0</text>
                <!-- Ideal Line -->
                <polyline points="${idealPoints.join(' ')}" fill="none" stroke="var(--text-tertiary)" stroke-width="1.5" stroke-dasharray="5,5" opacity="0.5"/>
                <!-- Actual Line -->
                <polyline points="${actualPoints.join(' ')}" fill="none" stroke="var(--accent-pm)" stroke-width="2.5" stroke-linecap="round"/>
                <!-- Current dot -->
                <circle cx="${padding + (daysPassed / totalDays) * chartW}" cy="${padding + ((totalPoints - remainingNow) / Math.max(1, totalPoints)) * chartH}" r="4" fill="var(--accent-pm)"/>
                <text x="${padding + (daysPassed / totalDays) * chartW + 8}" y="${padding + ((totalPoints - remainingNow) / Math.max(1, totalPoints)) * chartH + 4}" fill="var(--accent-pm)" font-size="10" font-weight="600">${remainingNow} left</text>
            </svg>
        </div>
    `;
}

// ================================================================
// ===== FEATURE 4: SAVED QUERIES =====
// ================================================================
function renderSavedQueries(state) {
    const queries = state.queries.filter(q => q.projectId === state.currentProject);
    if (queries.length === 0) return '';

    return `
        <div style="margin-bottom:16px;">
            <div style="font-size:0.75rem;text-transform:uppercase;color:var(--text-tertiary);font-weight:600;margin-bottom:8px;">📌 Saved Queries</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
                ${queries.map(q => `
                    <div class="filter-chip" style="cursor:pointer;display:flex;align-items:center;gap:6px;" onclick="Store.dispatch('LOAD_QUERY', ${JSON.stringify(q.filters).replace(/"/g, '&quot;')})">
                        ${q.name}
                        <button onclick="event.stopPropagation();Store.dispatch('DELETE_QUERY','${q.id}')" style="background:none;border:none;color:var(--text-tertiary);cursor:pointer;font-size:0.7rem;padding:0;">✕</button>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

window.saveCurrentQuery = () => {
    const name = prompt('Query name:');
    if (!name) return;
    const state = Store.getState();
    Store.dispatch('ADD_QUERY', {
        id: generateId(),
        name,
        filters: { ...state.filters },
        projectId: state.currentProject,
        userId: state.user?.id || '',
        createdAt: new Date().toISOString()
    });
};

// ================================================================
// ===== FEATURE 5: BULK OPERATIONS =====
// ================================================================
function renderBulkBar(state) {
    if (state.selectedTasks.length === 0) return '';
    return `
        <div class="bulk-bar" style="position:sticky;top:0;z-index:50;background:var(--accent-pm);color:white;padding:10px 20px;border-radius:var(--radius-md);margin-bottom:16px;display:flex;align-items:center;justify-content:space-between;animation:slideDown 0.2s ease;">
            <div style="display:flex;align-items:center;gap:12px;">
                <strong>${state.selectedTasks.length} selected</strong>
                <button onclick="Store.dispatch('CLEAR_SELECTION')" style="background:rgba(255,255,255,0.2);border:none;color:white;padding:4px 10px;border-radius:var(--radius-sm);cursor:pointer;font-size:0.8rem;">Clear</button>
            </div>
            <div style="display:flex;gap:8px;">
                <select id="bulk-status" style="font-size:0.8rem;padding:4px 8px;border-radius:var(--radius-sm);">
                    <option value="">Move to...</option>
                    <option value="todo">To Do</option>
                    <option value="inprogress">In Progress</option>
                    <option value="review">In Review</option>
                    <option value="done">Done</option>
                </select>
                <button onclick="bulkMoveSelected()" style="background:rgba(255,255,255,0.2);border:none;color:white;padding:4px 12px;border-radius:var(--radius-sm);cursor:pointer;font-size:0.8rem;">Apply</button>
                <select id="bulk-assignee" style="font-size:0.8rem;padding:4px 8px;border-radius:var(--radius-sm);">
                    <option value="">Assign to...</option>
                    ${state.agents.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}
                </select>
                <button onclick="bulkAssignSelected()" style="background:rgba(255,255,255,0.2);border:none;color:white;padding:4px 12px;border-radius:var(--radius-sm);cursor:pointer;font-size:0.8rem;">Assign</button>
                <button onclick="bulkDeleteSelected()" style="background:rgba(239,68,68,0.8);border:none;color:white;padding:4px 12px;border-radius:var(--radius-sm);cursor:pointer;font-size:0.8rem;">🗑 Delete</button>
            </div>
        </div>
    `;
}

window.bulkMoveSelected = () => {
    const status = document.getElementById('bulk-status')?.value;
    if (!status) return;
    Store.dispatch('BULK_UPDATE', { taskIds: Store.getState().selectedTasks, changes: { status } });
};

window.bulkAssignSelected = () => {
    const assignee = document.getElementById('bulk-assignee')?.value;
    if (!assignee) return;
    Store.dispatch('BULK_UPDATE', { taskIds: Store.getState().selectedTasks, changes: { assignee } });
};

window.bulkDeleteSelected = () => {
    showConfirm(`Delete ${Store.getState().selectedTasks.length} tasks?`, () => {
        Store.dispatch('BULK_DELETE', Store.getState().selectedTasks);
    });
};

// ================================================================
// ===== FEATURE 10: WORK ITEM TEMPLATES =====
// ================================================================
window.saveAsTemplate = () => {
    const name = prompt('Template name:');
    if (!name) return;
    const taskData = {
        title: $('#task-title').value.trim(),
        description: $('#task-description').value.trim(),
        assignee: $('#task-assignee').value,
        priority: $('#task-priority').value,
        type: $('#task-type').value,
        tags: $('#task-tags').value
    };
    Store.dispatch('ADD_TEMPLATE', {
        id: generateId(),
        name,
        data: taskData,
        projectId: Store.getState().currentProject,
        createdAt: new Date().toISOString()
    });
    alert('Template saved!');
};

window.loadTemplate = (templateId) => {
    const tmpl = Store.getState().templates.find(t => t.id === templateId);
    if (!tmpl) return;
    const d = tmpl.data;
    if (d.title) $('#task-title').value = d.title;
    if (d.description) $('#task-description').value = d.description;
    if (d.assignee) $('#task-assignee').value = d.assignee;
    if (d.priority) $('#task-priority').value = d.priority;
    if (d.type) $('#task-type').value = d.type;
    if (d.tags) $('#task-tags').value = d.tags;
};

// ================================================================
// ===== FEATURE 11: KEYBOARD SHORTCUTS =====
// ================================================================
document.addEventListener('keydown', (e) => {
    // Only when no modal is open and no input focused
    const modal = document.getElementById('task-modal');
    const authOverlay = document.getElementById('auth-overlay');
    const isModalOpen = (modal && modal.style.display === 'flex') || (authOverlay && authOverlay.style.display === 'flex');
    const isInputFocused = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

    if (isModalOpen || isInputFocused) {
        // Escape to close modal
        if (e.key === 'Escape') {
            closeTaskModal();
            closeAgentModal();
            document.getElementById('confirm-modal').style.display = 'none';
        }
        return;
    }

    switch (e.key.toLowerCase()) {
        case 'n': openTaskModal(); break;
        case 'd': Store.dispatch('SET_VIEW', 'dashboard'); break;
        case 'b': Store.dispatch('SET_VIEW', 'board'); break;
        case 'k': Store.dispatch('SET_VIEW', 'backlog'); break;
        case 's': Store.dispatch('SET_VIEW', 'sprints'); break;
        case 't': Store.dispatch('SET_VIEW', 'timeline'); break;
        case 'a': Store.dispatch('SET_VIEW', 'agents'); break;
        case 'p': Store.dispatch('SET_VIEW', 'projects'); break;
        case '?': showKeyboardShortcutsHelp(); break;
    }

    // Cmd/Ctrl + K = search focus
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.focus();
    }
});

function showKeyboardShortcutsHelp() {
    const shortcuts = [
        ['N', 'New Task'], ['D', 'Dashboard'], ['B', 'Board'], ['K', 'Backlog'],
        ['S', 'Sprints'], ['T', 'Timeline'], ['A', 'Agents'], ['P', 'Projects'],
        ['?', 'This Help'], ['Esc', 'Close Modal'], ['⌘K', 'Search']
    ];
    showConfirm('Keyboard Shortcuts:\n' + shortcuts.map(s => `${s[0]} → ${s[1]}`).join('\n'), () => { });
    document.getElementById('confirm-ok').textContent = 'Got it';
    document.getElementById('confirm-ok').style.background = 'var(--accent-pm)';
    document.getElementById('confirm-ok').style.borderColor = 'var(--accent-pm)';
    document.getElementById('confirm-message').style.whiteSpace = 'pre-line';
}

// ================================================================
// ===== FEATURE 12: DARK/LIGHT THEME TOGGLE =====
// ================================================================
window.toggleTheme = () => {
    const current = Store.getState().theme;
    Store.dispatch('SET_THEME', current === 'dark' ? 'light' : 'dark');
};

// ================================================================
// ===== FEATURE 13: EXPORT TO CSV =====
// ================================================================
window.exportCSV = () => {
    const state = Store.getState();
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    const headers = ['ID', 'Title', 'Status', 'Priority', 'Assignee', 'Type', 'Due Date', 'Sprint', 'Tags', 'Created', 'Updated'];
    const rows = tasks.map(t => {
        const agent = getAgentById(t.assignee);
        const sprint = state.sprints.find(s => s.id === t.sprintId);
        return [t.id, `"${t.title}"`, t.status, t.priority, agent?.name || '', t.type || 'Task', t.dueDate || '', sprint?.name || '', `"${(t.tags || []).join(',')}"`, t.createdAt || '', t.updatedAt || ''];
    });
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = 'agentflow-tasks.csv'; a.click();
    URL.revokeObjectURL(url);
};

// ================================================================
// ===== FEATURE 9: CAPACITY PLANNING (in Sprint view) =====
// ================================================================
function renderCapacitySection(state, sprintId) {
    const sprintTasks = state.tasks.filter(t => t.sprintId === sprintId);
    const agentLoads = {};
    sprintTasks.forEach(t => {
        if (t.assignee) {
            if (!agentLoads[t.assignee]) agentLoads[t.assignee] = { total: 0, done: 0 };
            agentLoads[t.assignee].total++;
            if (t.status === 'done') agentLoads[t.assignee].done++;
        }
    });

    return `
        <div style="margin-top:12px;">
            <h4 style="font-size:0.8rem;color:var(--text-tertiary);margin-bottom:8px;">Capacity by Agent</h4>
            ${Object.entries(agentLoads).map(([agentId, load]) => {
        const agent = getAgentById(agentId);
        const pct = load.total > 0 ? Math.round((load.done / load.total) * 100) : 0;
        const isOverloaded = load.total > 5;
        return `
                    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                        <span style="width:120px;font-size:0.8rem;color:var(--text-primary);">${agent ? agent.emoji + ' ' + agent.name.split(' ')[0] : agentId}</span>
                        <div style="flex:1;height:8px;background:var(--bg-tertiary);border-radius:4px;overflow:hidden;">
                            <div style="width:${pct}%;height:100%;background:${isOverloaded ? 'var(--priority-critical)' : 'var(--accent-pm)'};transition:width 0.3s;"></div>
                        </div>
                        <span style="font-size:0.75rem;color:${isOverloaded ? 'var(--priority-critical)' : 'var(--text-tertiary)'};">${load.done}/${load.total}${isOverloaded ? ' ⚠️' : ''}</span>
                    </div>`;
    }).join('')}
        </div>
    `;
}

// ================================================================
// ===== FEATURE 8: CUSTOMIZABLE DASHBOARD WIDGETS =====
// ================================================================
function renderVelocityWidget(state) {
    const sprints = state.sprints.filter(s => s.projectId === state.currentProject).slice(-5);
    if (sprints.length === 0) return '';

    const velocities = sprints.map(s => {
        const tasks = state.tasks.filter(t => t.sprintId === s.id && t.status === 'done');
        return { name: s.name, count: tasks.length };
    });

    const maxV = Math.max(...velocities.map(v => v.count), 1);
    const barWidth = Math.floor(300 / velocities.length) - 8;

    return `
        <div class="card" style="margin-top:16px;">
            <div class="card-header"><h3 class="card-title">📊 Velocity Chart</h3></div>
            <div style="display:flex;align-items:flex-end;gap:8px;height:120px;padding:16px;">
                ${velocities.map(v => `
                    <div style="display:flex;flex-direction:column;align-items:center;flex:1;">
                        <div style="width:${barWidth}px;height:${(v.count / maxV) * 80}px;background:linear-gradient(to top, var(--accent-pm), var(--accent-design));border-radius:4px 4px 0 0;min-height:4px;transition:height 0.5s;"></div>
                        <span style="font-size:0.7rem;color:var(--text-tertiary);margin-top:4px;">${v.count}</span>
                        <span style="font-size:0.65rem;color:var(--text-tertiary);max-width:${barWidth}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${v.name.substring(0, 8)}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

function renderTaskDistributionWidget(state) {
    const tasks = state.tasks.filter(t => t.projectId === state.currentProject);
    const types = {};
    tasks.forEach(t => { types[t.type || 'Task'] = (types[t.type || 'Task'] || 0) + 1; });
    const total = tasks.length || 1;
    const typeColors = { Task: 'var(--accent-pm)', Bug: 'var(--priority-critical)', 'User Story': 'var(--status-inprogress)', Feature: 'var(--status-done)', Epic: 'var(--accent-design)' };

    return `
        <div class="card" style="margin-top:16px;">
            <div class="card-header"><h3 class="card-title">🎯 Task Distribution</h3></div>
            <div style="padding:16px;display:flex;flex-direction:column;gap:8px;">
                ${Object.entries(types).map(([type, count]) => `
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span style="width:80px;font-size:0.8rem;color:var(--text-secondary);">${type}</span>
                        <div style="flex:1;height:10px;background:var(--bg-tertiary);border-radius:5px;overflow:hidden;">
                            <div style="width:${(count / total) * 100}%;height:100%;background:${typeColors[type] || 'var(--text-tertiary)'};border-radius:5px;transition:width 0.5s;"></div>
                        </div>
                        <span style="font-size:0.75rem;color:var(--text-tertiary);min-width:30px;">${count}</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

