# REQUIREMENTS & USER STORIES — AgentFlow
## Prepared by: Analyst Agent
## Date: 2026-02-12

---

## 👤 User Personas

### Persona 1: Team Lead (Primary)
- Manages a team of 5-10 developers
- Needs visibility into project progress and team workload
- Wants to quickly assign and reprioritize tasks

### Persona 2: Developer (Secondary)
- Works on assigned tasks daily
- Needs clear task descriptions and priorities
- Wants to update task status efficiently

---

## 📝 User Stories

### Epic 1: Dashboard
- **US-101**: As a team lead, I want to see a project overview dashboard so I can quickly assess project health
- **US-102**: As a user, I want to see task statistics (total, completed, in progress) so I can track progress
- **US-103**: As a user, I want to see recent activity so I know what changed
- **US-104**: As a user, I want to see upcoming deadlines so nothing falls through the cracks

### Epic 2: Task Management
- **US-201**: As a user, I want to create a new task with title, description, assignee, priority, due date, and tags
- **US-202**: As a user, I want to edit a task's details inline
- **US-203**: As a user, I want to delete a task with confirmation
- **US-204**: As a user, I want to change a task's status by dragging it between columns
- **US-205**: As a user, I want to filter tasks by assignee, priority, or status
- **US-206**: As a user, I want to search tasks by title or description

### Epic 3: Kanban Board
- **US-301**: As a user, I want to see tasks organized in columns (To Do, In Progress, Review, Done)
- **US-302**: As a user, I want to drag and drop tasks between columns to update status
- **US-303**: As a user, I want task cards to show priority, assignee avatar, due date, and tags
- **US-304**: As a user, I want column task counts to update in real-time

### Epic 4: Team Agents
- **US-401**: As a team lead, I want to see all team agent profiles with their roles and skills
- **US-402**: As a team lead, I want to see each agent's current task count and workload
- **US-403**: As a user, I want to click an agent to see their assigned tasks
- **US-404**: As a user, I want to see a workload distribution chart

### Epic 5: Project Management
- **US-501**: As a user, I want to switch between multiple projects
- **US-502**: As a user, I want to see project progress percentage
- **US-503**: As a user, I want to create a new project

### Epic 6: Timeline
- **US-601**: As a team lead, I want to see tasks on a timeline/Gantt view
- **US-602**: As a user, I want to see task durations visually

---

## 📊 Data Model Requirements

### Task
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| id | string (UUID) | yes | Auto-generated |
| title | string | yes | Max 100 chars |
| description | string | no | Max 500 chars |
| status | enum | yes | todo, inprogress, review, done |
| priority | enum | yes | low, medium, high, critical |
| assignee | string | no | Agent ID |
| dueDate | date | no | ISO 8601 |
| tags | string[] | no | Max 5 tags |
| projectId | string | yes | Reference to project |
| createdAt | datetime | yes | Auto-generated |
| updatedAt | datetime | yes | Auto-updated |
| order | number | yes | Sort order within column |

### Agent
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| id | string | yes | Unique slug |
| name | string | yes | Display name |
| role | string | yes | Job title |
| emoji | string | yes | Avatar emoji |
| color | string | yes | Accent color (HSL) |
| skills | string[] | yes | Skill tags |
| description | string | yes | Role summary |

### Project
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| id | string (UUID) | yes | Auto-generated |
| name | string | yes | Max 50 chars |
| description | string | no | Max 200 chars |
| createdAt | datetime | yes | Auto-generated |
| color | string | yes | Project accent color |

---

## ✅ Acceptance Criteria (Key)
- Tasks can be created with all fields and appear in correct column
- Drag and drop updates task status and persists to localStorage
- Dashboard stats update in real-time when tasks change
- All 7 team agents are visible with accurate workload counts
- Mobile responsive: kanban scrollable horizontally, modal full-screen
- Data persists across page reloads
