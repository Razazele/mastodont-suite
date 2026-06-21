# 🦣 Mastodont Suite

> A premium, local-first desktop task manager inspired by Jira — with GitHub Issues sync built in.

![Version](https://img.shields.io/badge/version-1.0.0-6366f1?style=flat-square)
![Electron](https://img.shields.io/badge/Electron-29-47848f?style=flat-square&logo=electron)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react)
![SQLite](https://img.shields.io/badge/SQLite-local--first-003b57?style=flat-square&logo=sqlite)

---

## What is Mastodont Suite?

Mastodont Suite is a fully offline-capable desktop task manager with four views:

- **Board** — Jira-style Kanban board with drag & drop columns and cards
- **Backlog** — Sortable table of all tasks across all columns
- **Sprints** — Time-boxed iteration planning with progress tracking
- **Settings** — GitHub account connection and two-way sync controls

Data is stored locally in a SQLite database (no account required to use the app), with optional two-way sync to GitHub Issues.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Desktop shell | Electron 29 |
| Frontend | React 18 + TypeScript + Vite 5 |
| State management | Zustand |
| Drag & drop | @dnd-kit |
| Local database | SQLite via `better-sqlite3` |
| Styling | Vanilla CSS (custom design system) |
| GitHub sync | GitHub REST API v3 |
| Auth token storage | Electron `safeStorage` (OS keychain) |
| Packaging | electron-builder |

---

## Project Structure

```
mastodont-suite/
├── electron/                   # Main process (Node.js / Electron)
│   ├── main.ts                 # App entry: window, OAuth protocol, IPC setup
│   ├── preload.ts              # Context bridge — exposes electronAPI to renderer
│   ├── db/
│   │   ├── schema.ts           # SQLite schema + migrations + seed data
│   │   └── queries.ts          # Typed CRUD helpers for all entities
│   └── ipc/
│       ├── boards.ts           # Board & column IPC handlers
│       ├── tasks.ts            # Task, subtask, label & sprint IPC handlers
│       ├── auth.ts             # GitHub OAuth flow + safeStorage token handling
│       └── sync.ts             # GitHub Issues push/pull sync engine
│
├── src/                        # Renderer process (React + Vite)
│   ├── main.tsx                # React entry point
│   ├── App.tsx                 # Root component + view router
│   ├── types/index.ts          # Global TypeScript types + window.electronAPI
│   ├── stores/appStore.ts      # Zustand global store
│   ├── styles/index.css        # Design system (tokens, components, animations)
│   └── components/
│       ├── Sidebar/            # Navigation sidebar with board list
│       ├── Header/             # Top bar: breadcrumb, search, sync button
│       ├── Board/              # Kanban board (DnD columns + cards)
│       ├── TaskCard/           # Draggable task card component
│       ├── TaskDetail/         # Task detail modal (full editing)
│       ├── Backlog/            # Sortable list view of all tasks
│       ├── Sprint/             # Sprint planning cards
│       └── Settings/           # GitHub auth + sync configuration
│
├── .env.example                # OAuth credential template (copy to .env)
├── vite.config.ts              # Vite config (dual renderer + main process build)
├── tsconfig.json               # TypeScript config (renderer)
├── tsconfig.electron.json      # TypeScript config (main process)
├── package.json
└── README.md                   # This file
```

---

## Getting Started

### Prerequisites

- **Node.js** v18+ (tested on v22)
- **npm** v9+
- Windows 10/11, macOS, or Linux

### First-time Setup

```powershell
# 1. Install dependencies (skip native compilation)
npm install --ignore-scripts

# 2. Download the Electron binary
node node_modules/electron/install.js

# 3. Download the prebuilt better-sqlite3 binary for Electron
#    (this avoids needing Python / Visual Studio build tools)
npx @electron/rebuild -f -w better-sqlite3

# 4. Start the app in development mode
npm run electron:dev
```

> **Why `--ignore-scripts` + `@electron/rebuild`?**
> `better-sqlite3` is a native Node addon that normally compiles from C++ source using Python and Visual Studio Build Tools. By using `--ignore-scripts` and then `@electron/rebuild`, we download a pre-compiled binary from GitHub instead — no Python needed.

### Running After the First Setup

On subsequent runs you only need:

```powershell
npm run electron:dev
```

---

## How to Use the App

### Creating a Project (Board)

1. In the **left sidebar**, click the **+** button next to "Projects"
2. Type a name and press **Enter**
3. Your new board opens automatically with default columns: Backlog, To Do, In Progress, In Review, Done

### Managing Columns

- **Add a column** — Click **"Add column"** at the right end of the board
- **Rename a column** — Click the `⋯` menu on any column → Rename
- **Delete a column** — Click the `⋯` menu → Delete (removes all tasks in it)
- **Color** — Column color is shown as the dot and the drop-zone highlight

### Creating Tasks

- **Quick add** — Click **"Add task"** at the bottom of any column, type a title, press Enter
- **Detailed add** — Create via quick add, then click the card to open the full detail panel

### Task Detail Panel

Click any task card to open the detail modal, where you can edit:

| Field | Description |
|---|---|
| **Title** | Click it to edit inline |
| **Description** | Click to edit, supports multi-line text |
| **Subtasks** | Checklist with progress bar; add with Enter key |
| **Labels** | Toggle labels on/off (bug, feature, improvement, etc.) |
| **Priority** | Low / Medium / High / Urgent |
| **Status** | Move the task to any column without drag & drop |
| **Story Points** | Numeric estimate (e.g. Fibonacci scale) |
| **Due Date** | Date picker; overdue dates turn red |
| **Assignee** | Free-text username field |

### Drag & Drop

- Drag any task card to a different column to move it
- The column highlights in its accent color when a card is dragged over it

### Backlog View

Click **Backlog** in the sidebar to see all tasks in a table. Click column headers to sort by:
- Title, Priority, Due Date, or Created Date

### Sprint Planning

1. Click **Sprints** in the sidebar
2. Click **New Sprint** → enter a name, start date, and end date
3. Assign tasks to sprints by opening the task detail panel and editing the Sprint field *(coming in v1.1)*

### Global Search

Type in the search bar in the header to filter tasks by title or description across the current board.

---

## GitHub Sync Setup

### Step 1 — Create an OAuth App on GitHub

1. Go to [github.com/settings/developers](https://github.com/settings/developers)
2. Click **New OAuth App**
3. Fill in:
   - **Application name**: Mastodont Suite
   - **Homepage URL**: `http://localhost:5173`
   - **Authorization callback URL**: `mastodont://callback`
4. Click **Register application**
5. Copy the **Client ID**
6. Click **Generate a new client secret** and copy it

### Step 2 — Configure the App

```powershell
# In the project root, copy the example env file
Copy-Item .env.example .env
```

Open `.env` and paste your credentials:

```env
VITE_GITHUB_CLIENT_ID=your_client_id_here
GITHUB_CLIENT_SECRET=your_client_secret_here
VITE_APP_PROTOCOL=mastodont
```

Restart the app after saving.

### Step 3 — Connect Your Account

1. Click **Connect GitHub** in the sidebar (or go to Settings)
2. Your browser opens GitHub's authorization page
3. Authorize the app — it redirects back via the `mastodont://` deep link
4. Your avatar appears in the sidebar — you're connected!

> Tokens are encrypted using Electron's `safeStorage` (backed by Windows Credential Manager / macOS Keychain) and never stored in plain text.

### Step 4 — Sync Tasks

Go to **Settings** and:

| Button | What it does |
|---|---|
| **Push to GitHub** | Creates/updates GitHub Issues for every task on the board |
| **Pull from GitHub** | Imports open GitHub Issues as new tasks (skips duplicates) |

Tasks linked to a GitHub Issue show a `#123` badge on their card. Clicking the badge opens the issue in your browser.

---

## Database

The SQLite database is stored at:

```
Windows:  %APPDATA%\mastodont-suite\mastodont.db
macOS:    ~/Library/Application Support/mastodont-suite/mastodont.db
Linux:    ~/.config/mastodont-suite/mastodont.db
```

### Schema Overview

```
boards          — Projects/workspaces
columns         — Swim lanes within a board
tasks           — Individual task items
subtasks        — Checklist items within a task
labels          — Colour-coded tags (bug, feature, etc.)
task_labels     — Many-to-many: tasks ↔ labels
sprints         — Time-boxed iterations
sprint_tasks    — Many-to-many: sprints ↔ tasks
auth_tokens     — Encrypted OAuth tokens (safeStorage)
sync_log        — Audit trail of GitHub sync operations
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm run electron:dev` | Start app in development mode with hot reload |
| `npm run dev` | Start just the Vite renderer (no Electron) |
| `npm run electron:build` | Build + package the app for distribution |
| `npm run lint` | Run ESLint |

---

## Building for Distribution

```powershell
npm run electron:build
```

Output is placed in the `release/` folder:
- **Windows**: `release/*.exe` (NSIS installer)
- **macOS**: `release/*.dmg`
- **Linux**: `release/*.AppImage`

---

## Known Limitations (v1.0)

- Sprint task assignment is done via the task detail panel status field; a drag-to-sprint UI is planned for v1.1
- Google sync is not yet implemented (GitHub sync is the primary integration in this version)
- Multi-user / team collaboration is not supported — this is a single-user local app
- The app must be restarted after changing `.env` credentials

---

## Troubleshooting

### App won't start — "Electron failed to install"
```powershell
node node_modules/electron/install.js
```

### better-sqlite3 error on startup
```powershell
npx @electron/rebuild -f -w better-sqlite3
```

### GitHub OAuth callback doesn't return to the app
Make sure the callback URL in your GitHub OAuth App settings is exactly:
```
mastodont://callback
```
And that `VITE_GITHUB_CLIENT_ID` in your `.env` matches the app's Client ID.

### GPU cache errors in console
These are harmless Chromium warnings about the disk cache on Windows. They don't affect functionality.

---

*Built with ❤️ — Mastodont Suite v1.0.0*
