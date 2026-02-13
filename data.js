/* ==========================================
   AgentFlow Data Layer — by Backend Developer Agent
   ========================================== */

// ===== TEAM AGENTS =====
const AGENTS = [
    {
        id: 'pm', name: 'Alex Morgan', role: 'Project Manager',
        emoji: '🎯', color: 'hsl(245, 85%, 65%)',
        skills: ['Scrum', 'Roadmapping', 'Stakeholder Mgmt', 'Risk Analysis', 'Sprint Planning'],
        description: 'Drives project focus and keeps the team moving on schedule. Manages scope, timelines, and cross-team communication.'
    },
    {
        id: 'analyst', name: 'Jordan Lee', role: 'Business Analyst',
        emoji: '📊', color: 'hsl(190, 90%, 55%)',
        skills: ['Requirements', 'User Stories', 'Data Modeling', 'Process Mapping', 'Acceptance Criteria'],
        description: 'Gathers and refines requirements, translates business needs into actionable user stories and acceptance criteria.'
    },
    {
        id: 'architect', name: 'Sam Rivera', role: 'Software Architect',
        emoji: '🏗️', color: 'hsl(38, 95%, 60%)',
        skills: ['System Design', 'API Design', 'Scalability', 'Design Patterns', 'Tech Stack'],
        description: 'Designs the system architecture, defines technical standards, and ensures scalable, maintainable solutions.'
    },
    {
        id: 'backend', name: 'Casey Chen', role: 'Back-end Developer',
        emoji: '⚙️', color: 'hsl(160, 75%, 50%)',
        skills: ['Node.js', 'Python', 'Databases', 'REST APIs', 'Security'],
        description: 'Implements server-side logic, database schemas, APIs, and ensures robust performance and security.'
    },
    {
        id: 'frontend', name: 'Riley Kim', role: 'Front-end Developer',
        emoji: '🎨', color: 'hsl(340, 82%, 62%)',
        skills: ['React', 'CSS/SCSS', 'TypeScript', 'Accessibility', 'Animations'],
        description: 'Builds responsive, accessible UI components with smooth interactions and pixel-perfect designs.'
    },
    {
        id: 'designer', name: 'Taylor Park', role: 'UX/Graphic Designer',
        emoji: '✨', color: 'hsl(280, 80%, 65%)',
        skills: ['Figma', 'User Research', 'Wireframing', 'Prototyping', 'Design Systems'],
        description: 'Creates intuitive user experiences, visual designs, and maintains the design system for consistency.'
    },
    {
        id: 'tester', name: 'Morgan Davis', role: 'Quality Tester',
        emoji: '🧪', color: 'hsl(170, 70%, 50%)',
        skills: ['Test Plans', 'Automation', 'Regression', 'Performance', 'Bug Tracking'],
        description: 'Ensures software quality through comprehensive testing strategies, bug tracking, and regression suites.'
    }
];

// ===== SEED DATA =====
const SEED_PROJECTS = [
    {
        id: 'proj-1', name: 'Website Redesign', description: 'Complete overhaul of the company website with modern design and improved UX.',
        createdAt: '2026-01-15T09:00:00Z', color: 'hsl(245, 85%, 65%)'
    },
    {
        id: 'proj-2', name: 'Mobile App MVP', description: 'Build the first version of our cross-platform mobile application.',
        createdAt: '2026-02-01T10:00:00Z', color: 'hsl(340, 82%, 62%)'
    },
    {
        id: 'proj-3', name: 'API Platform', description: 'Design and develop the public API platform for third-party integrations.',
        createdAt: '2026-02-10T08:00:00Z', color: 'hsl(160, 75%, 50%)'
    }
];

const SEED_TASKS = [
    // Website Redesign tasks
    { id: 't-001', title: 'Define project scope & milestones', description: 'Create comprehensive project brief with timelines and deliverables.', status: 'done', priority: 'critical', assignee: 'pm', dueDate: '2026-01-20', tags: ['planning'], projectId: 'proj-1', createdAt: '2026-01-15T09:00:00Z', updatedAt: '2026-01-20T14:00:00Z', order: 0 },
    { id: 't-002', title: 'Gather stakeholder requirements', description: 'Interview key stakeholders and document requirements.', status: 'done', priority: 'high', assignee: 'analyst', dueDate: '2026-01-25', tags: ['research', 'requirements'], projectId: 'proj-1', createdAt: '2026-01-16T10:00:00Z', updatedAt: '2026-01-24T16:00:00Z', order: 1 },
    { id: 't-003', title: 'Design system architecture', description: 'Define tech stack, component architecture, and data flow.', status: 'done', priority: 'high', assignee: 'architect', dueDate: '2026-01-28', tags: ['architecture'], projectId: 'proj-1', createdAt: '2026-01-17T11:00:00Z', updatedAt: '2026-01-27T15:00:00Z', order: 2 },
    { id: 't-004', title: 'Create wireframes for all pages', description: 'Low-fidelity wireframes for homepage, about, services, contact, and blog.', status: 'done', priority: 'high', assignee: 'designer', dueDate: '2026-02-01', tags: ['design', 'wireframes'], projectId: 'proj-1', createdAt: '2026-01-20T09:00:00Z', updatedAt: '2026-02-01T12:00:00Z', order: 3 },
    { id: 't-005', title: 'Design visual mockups', description: 'High-fidelity mockups based on approved wireframes.', status: 'review', priority: 'high', assignee: 'designer', dueDate: '2026-02-10', tags: ['design', 'mockups'], projectId: 'proj-1', createdAt: '2026-02-02T09:00:00Z', updatedAt: '2026-02-09T17:00:00Z', order: 0 },
    { id: 't-006', title: 'Implement design system & tokens', description: 'CSS custom properties, typography, spacing, and color system.', status: 'inprogress', priority: 'high', assignee: 'frontend', dueDate: '2026-02-14', tags: ['frontend', 'css'], projectId: 'proj-1', createdAt: '2026-02-03T10:00:00Z', updatedAt: '2026-02-12T11:00:00Z', order: 0 },
    { id: 't-007', title: 'Build responsive navigation', description: 'Desktop nav with mega menu, mobile hamburger with slide-out.', status: 'inprogress', priority: 'medium', assignee: 'frontend', dueDate: '2026-02-15', tags: ['frontend', 'responsive'], projectId: 'proj-1', createdAt: '2026-02-05T09:00:00Z', updatedAt: '2026-02-12T14:00:00Z', order: 1 },
    { id: 't-008', title: 'Set up CMS backend', description: 'Configure headless CMS for content management.', status: 'inprogress', priority: 'medium', assignee: 'backend', dueDate: '2026-02-16', tags: ['backend', 'cms'], projectId: 'proj-1', createdAt: '2026-02-06T10:00:00Z', updatedAt: '2026-02-11T16:00:00Z', order: 2 },
    { id: 't-009', title: 'Build homepage components', description: 'Hero, features grid, testimonials, and CTA sections.', status: 'todo', priority: 'high', assignee: 'frontend', dueDate: '2026-02-18', tags: ['frontend', 'components'], projectId: 'proj-1', createdAt: '2026-02-07T09:00:00Z', updatedAt: '2026-02-07T09:00:00Z', order: 0 },
    { id: 't-010', title: 'Create REST API endpoints', description: 'CRUD endpoints for pages, blog posts, and contact form.', status: 'todo', priority: 'medium', assignee: 'backend', dueDate: '2026-02-19', tags: ['backend', 'api'], projectId: 'proj-1', createdAt: '2026-02-08T10:00:00Z', updatedAt: '2026-02-08T10:00:00Z', order: 1 },
    { id: 't-011', title: 'Write E2E test suite', description: 'End-to-end tests for critical user flows.', status: 'todo', priority: 'medium', assignee: 'tester', dueDate: '2026-02-22', tags: ['testing', 'automation'], projectId: 'proj-1', createdAt: '2026-02-09T11:00:00Z', updatedAt: '2026-02-09T11:00:00Z', order: 2 },
    { id: 't-012', title: 'Performance audit & optimization', description: 'Lighthouse audit, image optimization, lazy loading.', status: 'todo', priority: 'low', assignee: 'tester', dueDate: '2026-02-25', tags: ['testing', 'performance'], projectId: 'proj-1', createdAt: '2026-02-10T09:00:00Z', updatedAt: '2026-02-10T09:00:00Z', order: 3 },
    { id: 't-013', title: 'SEO strategy & implementation', description: 'Meta tags, structured data, sitemap, robots.txt.', status: 'todo', priority: 'medium', assignee: 'analyst', dueDate: '2026-02-24', tags: ['seo', 'content'], projectId: 'proj-1', createdAt: '2026-02-10T10:00:00Z', updatedAt: '2026-02-10T10:00:00Z', order: 4 },
    // Mobile App tasks
    { id: 't-014', title: 'Mobile app requirements doc', description: 'Feature requirements and user flow diagrams for MVP.', status: 'done', priority: 'critical', assignee: 'analyst', dueDate: '2026-02-05', tags: ['mobile', 'requirements'], projectId: 'proj-2', createdAt: '2026-02-01T10:00:00Z', updatedAt: '2026-02-05T15:00:00Z', order: 0 },
    { id: 't-015', title: 'Mobile architecture design', description: 'Cross-platform architecture with shared business logic.', status: 'inprogress', priority: 'high', assignee: 'architect', dueDate: '2026-02-14', tags: ['mobile', 'architecture'], projectId: 'proj-2', createdAt: '2026-02-06T09:00:00Z', updatedAt: '2026-02-12T10:00:00Z', order: 0 },
    { id: 't-016', title: 'Design mobile UI kit', description: 'Component library for iOS and Android following platform guidelines.', status: 'inprogress', priority: 'high', assignee: 'designer', dueDate: '2026-02-15', tags: ['mobile', 'design'], projectId: 'proj-2', createdAt: '2026-02-07T10:00:00Z', updatedAt: '2026-02-12T14:00:00Z', order: 1 },
    { id: 't-017', title: 'Set up mobile CI/CD pipeline', description: 'Automated builds, tests, and deployment for both platforms.', status: 'todo', priority: 'medium', assignee: 'backend', dueDate: '2026-02-20', tags: ['mobile', 'devops'], projectId: 'proj-2', createdAt: '2026-02-08T11:00:00Z', updatedAt: '2026-02-08T11:00:00Z', order: 0 },
    // API Platform tasks
    { id: 't-018', title: 'API specification document', description: 'OpenAPI 3.0 specification for all public endpoints.', status: 'review', priority: 'critical', assignee: 'architect', dueDate: '2026-02-13', tags: ['api', 'documentation'], projectId: 'proj-3', createdAt: '2026-02-10T08:00:00Z', updatedAt: '2026-02-12T16:00:00Z', order: 0 },
    { id: 't-019', title: 'API authentication system', description: 'OAuth 2.0 + API key authentication with rate limiting.', status: 'todo', priority: 'critical', assignee: 'backend', dueDate: '2026-02-18', tags: ['api', 'security'], projectId: 'proj-3', createdAt: '2026-02-11T09:00:00Z', updatedAt: '2026-02-11T09:00:00Z', order: 0 },
    { id: 't-020', title: 'Developer portal design', description: 'Design the developer documentation and API explorer portal.', status: 'todo', priority: 'high', assignee: 'designer', dueDate: '2026-02-20', tags: ['api', 'design'], projectId: 'proj-3', createdAt: '2026-02-12T10:00:00Z', updatedAt: '2026-02-12T10:00:00Z', order: 1 }
];

const SEED_NOTIFICATIONS = [
    { id: 'n-1', text: '<strong>Taylor Park</strong> completed the wireframes for homepage', emoji: '✨', time: '10 min ago', read: false },
    { id: 'n-2', text: '<strong>Casey Chen</strong> pushed updates to the CMS backend', emoji: '⚙️', time: '25 min ago', read: false },
    { id: 'n-3', text: '<strong>Sam Rivera</strong> submitted API spec for review', emoji: '🏗️', time: '1 hour ago', read: false },
    { id: 'n-4', text: '<strong>Riley Kim</strong> started working on design system tokens', emoji: '🎨', time: '2 hours ago', read: true },
    { id: 'n-5', text: 'Sprint 3 planning meeting tomorrow at 10:00 AM', emoji: '📅', time: '3 hours ago', read: true }
];

// ===== UTILITY FUNCTIONS =====
function generateId() {
    return 'id-' + crypto.randomUUID().slice(0, 8);
}

function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function isOverdue(dateStr) {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date() && new Date(dateStr).toDateString() !== new Date().toDateString();
}

function getAgentById(id) {
    return AGENTS.find(a => a.id === id) || null;
}

function getPriorityColor(priority) {
    const map = { low: 'var(--priority-low)', medium: 'var(--priority-medium)', high: 'var(--priority-high)', critical: 'var(--priority-critical)' };
    return map[priority] || 'var(--text-tertiary)';
}

function getStatusColor(status) {
    const map = { todo: 'var(--status-todo)', inprogress: 'var(--status-inprogress)', review: 'var(--status-review)', done: 'var(--status-done)' };
    return map[status] || 'var(--text-tertiary)';
}

function getStatusLabel(status) {
    const map = { todo: 'To Do', inprogress: 'In Progress', review: 'In Review', done: 'Done' };
    return map[status] || status;
}
