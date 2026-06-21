import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'

let db: Database.Database

export function getDb(): Database.Database {
  if (!db) {
    const dbPath = join(app.getPath('userData'), 'mastodont.db')
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
  }
  return db
}

export function setupDatabase(): void {
  const db = getDb()

  db.exec(`
    -- Boards
    CREATE TABLE IF NOT EXISTS boards (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT DEFAULT '',
      github_repo TEXT DEFAULT NULL,
      github_project_id TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Columns (swim lanes)
    CREATE TABLE IF NOT EXISTS columns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      board_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      color TEXT DEFAULT '#4f46e5',
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    -- Labels
    CREATE TABLE IF NOT EXISTS labels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#6366f1',
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Sprints
    CREATE TABLE IF NOT EXISTS sprints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      board_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'planning',
      start_date TEXT DEFAULT NULL,
      end_date TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (board_id) REFERENCES boards(id) ON DELETE CASCADE
    );

    -- Tasks
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      column_id INTEGER NOT NULL,
      sprint_id INTEGER DEFAULT NULL,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      priority TEXT NOT NULL DEFAULT 'medium',
      story_points INTEGER DEFAULT NULL,
      due_date TEXT DEFAULT NULL,
      assignee TEXT DEFAULT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      github_issue_number INTEGER DEFAULT NULL,
      github_issue_url TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (column_id) REFERENCES columns(id) ON DELETE CASCADE,
      FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE SET NULL
    );

    -- Subtasks
    CREATE TABLE IF NOT EXISTS subtasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      position INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    -- Task <-> Label join table
    CREATE TABLE IF NOT EXISTS task_labels (
      task_id INTEGER NOT NULL,
      label_id INTEGER NOT NULL,
      PRIMARY KEY (task_id, label_id),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
      FOREIGN KEY (label_id) REFERENCES labels(id) ON DELETE CASCADE
    );

    -- Sprint <-> Task join table
    CREATE TABLE IF NOT EXISTS sprint_tasks (
      sprint_id INTEGER NOT NULL,
      task_id INTEGER NOT NULL,
      PRIMARY KEY (sprint_id, task_id),
      FOREIGN KEY (sprint_id) REFERENCES sprints(id) ON DELETE CASCADE,
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    -- Sync log
    CREATE TABLE IF NOT EXISTS sync_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entity_type TEXT NOT NULL,
      entity_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'github',
      status TEXT NOT NULL DEFAULT 'pending',
      error TEXT DEFAULT NULL,
      synced_at TEXT DEFAULT (datetime('now'))
    );

    -- Auth tokens (encrypted via safeStorage, stored as blob)
    CREATE TABLE IF NOT EXISTS auth_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL UNIQUE,
      encrypted_token BLOB NOT NULL,
      user_login TEXT DEFAULT NULL,
      user_name TEXT DEFAULT NULL,
      user_avatar TEXT DEFAULT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Seed default labels if none exist
    INSERT OR IGNORE INTO labels (id, name, color) VALUES
      (1, 'bug', '#ef4444'),
      (2, 'feature', '#6366f1'),
      (3, 'improvement', '#10b981'),
      (4, 'docs', '#f59e0b'),
      (5, 'urgent', '#f43f5e'),
      (6, 'design', '#8b5cf6');
  `)

  // Seed a default board if none exist
  const boardCount = db.prepare('SELECT COUNT(*) as count FROM boards').get() as { count: number }
  if (boardCount.count === 0) {
    const boardStmt = db.prepare(
      "INSERT INTO boards (name, description) VALUES (?, ?)"
    )
    const boardResult = boardStmt.run('My First Project', 'Welcome to Mastodont Suite! 🦣')
    const boardId = boardResult.lastInsertRowid as number

    const colStmt = db.prepare(
      'INSERT INTO columns (board_id, name, color, position) VALUES (?, ?, ?, ?)'
    )
    colStmt.run(boardId, 'Backlog', '#64748b', 0)
    colStmt.run(boardId, 'To Do', '#6366f1', 1)
    colStmt.run(boardId, 'In Progress', '#f59e0b', 2)
    colStmt.run(boardId, 'In Review', '#8b5cf6', 3)
    colStmt.run(boardId, 'Done', '#10b981', 4)
  }
}
