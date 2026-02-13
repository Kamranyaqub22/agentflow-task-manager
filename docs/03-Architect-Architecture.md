# ARCHITECTURE DOCUMENT — AgentFlow
## Prepared by: Architect Agent
## Date: 2026-02-12

---

## 🏛️ Architecture Overview

### Pattern: Single-Page Application (SPA) with Centralized State Store
- **No framework dependencies** — vanilla JS with custom reactive store
- **Event-driven architecture** — components subscribe to state changes
- **Offline-first** — localStorage as primary persistence layer
- **Module pattern** — ES modules with clear separation of concerns

---

## 📁 File Structure

```
Task Manager/
├── index.html              # Single HTML entry point
├── styles.css              # Complete design system & component styles
├── data.js                 # Data models, seed data, agent definitions
├── app.js                  # Application logic, state management, rendering
├── docs/                   # Agent deliverables
│   ├── 01-PM-ProjectBrief.md
│   ├── 02-Analyst-Requirements.md
│   ├── 03-Architect-Architecture.md
│   ├── 04-Designer-DesignSystem.md
│   └── 05-Tester-TestReport.md
└── TEAM_AGENTS.md          # Team process document
```

---

## 🔄 State Management Architecture

```
┌──────────────────────────────────────────────┐
│                  AppStore                     │
│  ┌─────────────────────────────────────────┐ │
│  │ state = {                               │ │
│  │   projects: [],                         │ │
│  │   tasks: [],                            │ │
│  │   agents: [],                           │ │
│  │   currentView: 'dashboard',             │ │
│  │   currentProject: null,                 │ │
│  │   filters: {},                          │ │
│  │   notifications: []                     │ │
│  │ }                                       │ │
│  └─────────────────────────────────────────┘ │
│                                              │
│  dispatch(action) → reducer → newState       │
│         ↓                                    │
│  notify(subscribers) → re-render components  │
│         ↓                                    │
│  persist(state) → localStorage               │
└──────────────────────────────────────────────┘
```

### Store API
```javascript
Store.getState()              // Read current state
Store.dispatch(action, data)  // Modify state
Store.subscribe(fn)           // Listen for changes
Store.persist()               // Save to localStorage
Store.hydrate()               // Load from localStorage
```

---

## 🧩 Component Architecture

```
App
├── Sidebar
│   ├── Logo
│   ├── Navigation
│   └── ProjectMiniCard
├── TopBar
│   ├── Breadcrumb
│   ├── SearchBar
│   ├── NotificationButton
│   └── NewTaskButton
├── ContentArea (view router)
│   ├── DashboardView
│   │   ├── StatsCards
│   │   ├── ProgressChart
│   │   ├── RecentActivity
│   │   ├── TeamOverview
│   │   └── UpcomingDeadlines
│   ├── BoardView
│   │   ├── BoardFilters
│   │   └── KanbanColumns (x4)
│   │       └── TaskCards (draggable)
│   ├── TimelineView
│   │   └── GanttChart
│   ├── AgentsView
│   │   └── AgentCards (x7)
│   ├── WorkloadView
│   │   └── WorkloadChart
│   └── ProjectsView
│       └── ProjectCards
├── TaskModal (create/edit)
└── NotificationPanel
```

---

## 🔀 Data Flow

```
User Action → Event Handler → Store.dispatch()
                                    ↓
                              State Update
                                    ↓
                    ┌───────────────┼───────────────┐
                    ↓               ↓               ↓
              Re-render        Persist to      Update
              Components       localStorage    Notifications
```

---

## 🎯 Key Design Decisions

1. **Vanilla JS over frameworks**: Zero build step, instant load, easy deployment
2. **Single HTML file**: All views rendered dynamically via JS — SPA behavior
3. **CSS Custom Properties**: Design tokens for theming, easy dark/light mode
4. **HTML5 Drag & Drop API**: Native browser support for kanban interactions
5. **UUID generation**: crypto.randomUUID() for unique IDs
6. **Event delegation**: Single event listeners on parent containers for performance
7. **Render functions**: Each view has a dedicated render function returning HTML strings
8. **Responsive breakpoints**: 768px (tablet), 480px (mobile)
