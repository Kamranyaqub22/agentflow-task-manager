# DESIGN SYSTEM — AgentFlow
## Prepared by: UX/Graphic Designer Agent
## Date: 2026-02-12

---

## 🎨 Design Philosophy
- **Premium Dark Mode** — Deep, rich backgrounds with vibrant accents
- **Glassmorphism** — Frosted glass cards with backdrop blur
- **Micro-animations** — Subtle transitions for every interaction
- **Data-dense but clean** — Show lots of info without clutter

---

## 🎨 Color Palette

### Base (Dark Theme)
| Token | Value | Usage |
|-------|-------|-------|
| --bg-primary | hsl(230, 25%, 7%) | App background |
| --bg-secondary | hsl(230, 20%, 11%) | Sidebar, cards |
| --bg-tertiary | hsl(230, 18%, 15%) | Elevated cards |
| --bg-hover | hsl(230, 18%, 18%) | Hover states |
| --surface-glass | rgba(255,255,255,0.03) | Glass panels |
| --border | rgba(255,255,255,0.08) | Subtle borders |
| --border-hover | rgba(255,255,255,0.15) | Hover borders |

### Text
| Token | Value | Usage |
|-------|-------|-------|
| --text-primary | hsl(0, 0%, 95%) | Headings, primary |
| --text-secondary | hsl(230, 10%, 65%) | Body text |
| --text-tertiary | hsl(230, 10%, 45%) | Subtle labels |

### Accents (Agent Colors)
| Agent | Color | HSL |
|-------|-------|-----|
| Project Manager | Electric Indigo | hsl(245, 85%, 65%) |
| Analyst | Cyan | hsl(190, 90%, 55%) |
| Architect | Amber | hsl(38, 95%, 60%) |
| Backend Dev | Emerald | hsl(160, 75%, 50%) |
| Frontend Dev | Rose | hsl(340, 82%, 62%) |
| UX Designer | Violet | hsl(280, 80%, 65%) |
| Tester | Teal | hsl(170, 70%, 50%) |

### Status Colors
| Status | Color |
|--------|-------|
| To Do | hsl(220, 15%, 50%) |
| In Progress | hsl(210, 100%, 60%) |
| Review | hsl(38, 95%, 60%) |
| Done | hsl(145, 65%, 50%) |

### Priority Colors
| Priority | Color |
|----------|-------|
| Low | hsl(145, 65%, 50%) |
| Medium | hsl(45, 90%, 55%) |
| High | hsl(25, 95%, 55%) |
| Critical | hsl(0, 80%, 58%) |

---

## 🔤 Typography
- **Font Family**: Inter (Google Fonts)
  - Headings: 700-800 weight
  - Body: 400-500 weight
  - Labels: 500-600 weight, uppercase, letter-spacing
- **Monospace**: JetBrains Mono (for tags, IDs, code)

### Scale
| Element | Size | Weight | Letter-spacing |
|---------|------|--------|---------------|
| Page Title | 1.75rem | 800 | -0.025em |
| Section Title | 1.25rem | 700 | -0.02em |
| Card Title | 0.9375rem | 600 | 0 |
| Body | 0.875rem | 400 | 0 |
| Label | 0.6875rem | 600 | 0.05em |
| Tag | 0.6875rem | 500 | 0 |

---

## 📐 Spacing & Layout
- Base unit: 4px
- Sidebar width: 260px (collapsed: 72px)
- Card padding: 20px
- Card border-radius: 16px
- Gap between cards: 16px
- Content max-width: 1400px

---

## 🌊 Animation Specs
- **Default transition**: 0.2s cubic-bezier(0.4, 0, 0.2, 1)
- **Enter animations**: 0.3s cubic-bezier(0, 0, 0.2, 1)
- **Exit animations**: 0.2s cubic-bezier(0.4, 0, 1, 1)
- **Stagger delay**: 0.05s per item
- **Hover scale**: transform: scale(1.02)
- **Card hover**: translateY(-2px) + shadow elevation increase

---

## 🃏 Component Specs

### Task Card
- Glass background with 1px border
- Left accent stripe (4px) matching priority color
- Shows: title, assignee avatar, priority dot, due date, tags
- Hover: elevate + border glow
- Dragging: opacity 0.5, scale 0.95

### Agent Card  
- Large card with gradient header matching agent color
- Circular avatar with emoji
- Skills as pill badges
- Task count + workload bar
- Hover: soft glow effect

### Stat Card
- Icon with gradient background circle
- Large number display
- Subtle trend indicator
- Glass surface

### Progress Ring
- SVG circle with animated stroke-dasharray
- Gradient stroke
- Center percentage text
