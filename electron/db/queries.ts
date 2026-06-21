import { getDb } from './schema'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface Board {
  id: number
  name: string
  description: string
  github_repo: string | null
  github_project_id: string | null
  created_at: string
  updated_at: string
}

export interface Column {
  id: number
  board_id: number
  name: string
  color: string
  position: number
  created_at: string
}

export interface Task {
  id: number
  column_id: number
  sprint_id: number | null
  title: string
  description: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  story_points: number | null
  due_date: string | null
  assignee: string | null
  position: number
  github_issue_number: number | null
  github_issue_url: string | null
  created_at: string
  updated_at: string
  labels?: Label[]
}

export interface Subtask {
  id: number
  task_id: number
  title: string
  completed: boolean
  position: number
  created_at: string
}

export interface Label {
  id: number
  name: string
  color: string
}

export interface Sprint {
  id: number
  board_id: number
  name: string
  status: 'planning' | 'active' | 'completed'
  start_date: string | null
  end_date: string | null
  created_at: string
}

// ─── Board Queries ─────────────────────────────────────────────────────────────

export const boardQueries = {
  getAll(): Board[] {
    return getDb().prepare('SELECT * FROM boards ORDER BY created_at DESC').all() as Board[]
  },
  getById(id: number): Board | undefined {
    return getDb().prepare('SELECT * FROM boards WHERE id = ?').get(id) as Board | undefined
  },
  create(data: { name: string; description?: string }): Board {
    const db = getDb()
    const result = db
      .prepare("INSERT INTO boards (name, description) VALUES (?, ?)")
      .run(data.name, data.description ?? '')
    return boardQueries.getById(result.lastInsertRowid as number)!
  },
  update(id: number, data: Partial<{ name: string; description: string; github_repo: string; github_project_id: string }>): Board {
    const db = getDb()
    const fields = Object.keys(data).map((k) => `${k} = ?`).join(', ')
    db.prepare(`UPDATE boards SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...Object.values(data), id)
    return boardQueries.getById(id)!
  },
  delete(id: number): void {
    getDb().prepare('DELETE FROM boards WHERE id = ?').run(id)
  },
}

// ─── Column Queries ────────────────────────────────────────────────────────────

export const columnQueries = {
  getByBoard(boardId: number): Column[] {
    return getDb()
      .prepare('SELECT * FROM columns WHERE board_id = ? ORDER BY position ASC')
      .all(boardId) as Column[]
  },
  create(data: { boardId: number; name: string; color?: string }): Column {
    const db = getDb()
    const maxPos = (db
      .prepare('SELECT MAX(position) as mp FROM columns WHERE board_id = ?')
      .get(data.boardId) as { mp: number | null }).mp ?? -1
    const result = db
      .prepare('INSERT INTO columns (board_id, name, color, position) VALUES (?, ?, ?, ?)')
      .run(data.boardId, data.name, data.color ?? '#6366f1', maxPos + 1)
    return db.prepare('SELECT * FROM columns WHERE id = ?').get(result.lastInsertRowid) as Column
  },
  update(id: number, data: Partial<{ name: string; color: string; position: number }>): Column {
    const db = getDb()
    const fields = Object.keys(data).map((k) => `${k} = ?`).join(', ')
    db.prepare(`UPDATE columns SET ${fields} WHERE id = ?`).run(...Object.values(data), id)
    return db.prepare('SELECT * FROM columns WHERE id = ?').get(id) as Column
  },
  delete(id: number): void {
    getDb().prepare('DELETE FROM columns WHERE id = ?').run(id)
  },
  reorder(boardId: number, columnIds: number[]): void {
    const db = getDb()
    const stmt = db.prepare('UPDATE columns SET position = ? WHERE id = ? AND board_id = ?')
    const reorderAll = db.transaction(() => {
      columnIds.forEach((colId, idx) => stmt.run(idx, colId, boardId))
    })
    reorderAll()
  },
}

// ─── Task Queries ──────────────────────────────────────────────────────────────

export const taskQueries = {
  getByBoard(boardId: number): Task[] {
    const db = getDb()
    const tasks = db.prepare(`
      SELECT t.* FROM tasks t
      JOIN columns c ON c.id = t.column_id
      WHERE c.board_id = ?
      ORDER BY t.position ASC
    `).all(boardId) as Task[]

    const labelStmt = db.prepare(`
      SELECT l.* FROM labels l
      JOIN task_labels tl ON tl.label_id = l.id
      WHERE tl.task_id = ?
    `)
    return tasks.map((t) => ({ ...t, labels: labelStmt.all(t.id) as Label[] }))
  },
  getById(id: number): Task | undefined {
    const db = getDb()
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as Task | undefined
    if (!task) return undefined
    const labels = db.prepare(`
      SELECT l.* FROM labels l
      JOIN task_labels tl ON tl.label_id = l.id
      WHERE tl.task_id = ?
    `).all(id) as Label[]
    return { ...task, labels }
  },
  create(data: {
    columnId: number
    title: string
    description?: string
    priority?: string
    storyPoints?: number
    dueDate?: string
    assignee?: string
  }): Task {
    const db = getDb()
    const maxPos = (db
      .prepare('SELECT MAX(position) as mp FROM tasks WHERE column_id = ?')
      .get(data.columnId) as { mp: number | null }).mp ?? -1
    const result = db.prepare(`
      INSERT INTO tasks (column_id, title, description, priority, story_points, due_date, assignee, position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      data.columnId,
      data.title,
      data.description ?? '',
      data.priority ?? 'medium',
      data.storyPoints ?? null,
      data.dueDate ?? null,
      data.assignee ?? null,
      maxPos + 1
    )
    return taskQueries.getById(result.lastInsertRowid as number)!
  },
  update(id: number, data: Record<string, unknown>): Task {
    const db = getDb()
    // Map camelCase keys to snake_case
    const keyMap: Record<string, string> = {
      columnId: 'column_id',
      sprintId: 'sprint_id',
      storyPoints: 'story_points',
      dueDate: 'due_date',
      githubIssueNumber: 'github_issue_number',
      githubIssueUrl: 'github_issue_url',
    }
    const mapped: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(data)) {
      mapped[keyMap[k] ?? k] = v
    }
    const fields = Object.keys(mapped).map((k) => `${k} = ?`).join(', ')
    db.prepare(`UPDATE tasks SET ${fields}, updated_at = datetime('now') WHERE id = ?`)
      .run(...Object.values(mapped), id)
    return taskQueries.getById(id)!
  },
  delete(id: number): void {
    getDb().prepare('DELETE FROM tasks WHERE id = ?').run(id)
  },
  move(taskId: number, columnId: number, position: number): void {
    getDb()
      .prepare("UPDATE tasks SET column_id = ?, position = ?, updated_at = datetime('now') WHERE id = ?")
      .run(columnId, position, taskId)
  },
  search(query: string): Task[] {
    const db = getDb()
    const tasks = db.prepare(`
      SELECT t.* FROM tasks t
      WHERE t.title LIKE ? OR t.description LIKE ?
      ORDER BY t.updated_at DESC
      LIMIT 50
    `).all(`%${query}%`, `%${query}%`) as Task[]
    return tasks
  },
}

// ─── Subtask Queries ───────────────────────────────────────────────────────────

export const subtaskQueries = {
  getByTask(taskId: number): Subtask[] {
    return getDb()
      .prepare('SELECT * FROM subtasks WHERE task_id = ? ORDER BY position ASC')
      .all(taskId) as Subtask[]
  },
  create(data: { taskId: number; title: string }): Subtask {
    const db = getDb()
    const maxPos = (db
      .prepare('SELECT MAX(position) as mp FROM subtasks WHERE task_id = ?')
      .get(data.taskId) as { mp: number | null }).mp ?? -1
    const result = db
      .prepare('INSERT INTO subtasks (task_id, title, position) VALUES (?, ?, ?)')
      .run(data.taskId, data.title, maxPos + 1)
    return db.prepare('SELECT * FROM subtasks WHERE id = ?').get(result.lastInsertRowid) as Subtask
  },
  update(id: number, data: Partial<{ title: string; completed: boolean }>): Subtask {
    const db = getDb()
    const fields = Object.keys(data).map((k) => `${k} = ?`).join(', ')
    db.prepare(`UPDATE subtasks SET ${fields} WHERE id = ?`).run(...Object.values(data), id)
    return db.prepare('SELECT * FROM subtasks WHERE id = ?').get(id) as Subtask
  },
  delete(id: number): void {
    getDb().prepare('DELETE FROM subtasks WHERE id = ?').run(id)
  },
}

// ─── Label Queries ─────────────────────────────────────────────────────────────

export const labelQueries = {
  getAll(): Label[] {
    return getDb().prepare('SELECT * FROM labels ORDER BY name ASC').all() as Label[]
  },
  create(data: { name: string; color: string }): Label {
    const db = getDb()
    const result = db
      .prepare('INSERT INTO labels (name, color) VALUES (?, ?)')
      .run(data.name, data.color)
    return db.prepare('SELECT * FROM labels WHERE id = ?').get(result.lastInsertRowid) as Label
  },
  delete(id: number): void {
    getDb().prepare('DELETE FROM labels WHERE id = ?').run(id)
  },
  assignToTask(taskId: number, labelId: number): void {
    getDb()
      .prepare('INSERT OR IGNORE INTO task_labels (task_id, label_id) VALUES (?, ?)')
      .run(taskId, labelId)
  },
  removeFromTask(taskId: number, labelId: number): void {
    getDb()
      .prepare('DELETE FROM task_labels WHERE task_id = ? AND label_id = ?')
      .run(taskId, labelId)
  },
}

// ─── Sprint Queries ────────────────────────────────────────────────────────────

export const sprintQueries = {
  getByBoard(boardId: number): Sprint[] {
    return getDb()
      .prepare('SELECT * FROM sprints WHERE board_id = ? ORDER BY created_at DESC')
      .all(boardId) as Sprint[]
  },
  create(data: { boardId: number; name: string; startDate?: string; endDate?: string }): Sprint {
    const db = getDb()
    const result = db
      .prepare('INSERT INTO sprints (board_id, name, start_date, end_date) VALUES (?, ?, ?, ?)')
      .run(data.boardId, data.name, data.startDate ?? null, data.endDate ?? null)
    return db.prepare('SELECT * FROM sprints WHERE id = ?').get(result.lastInsertRowid) as Sprint
  },
  update(id: number, data: Partial<{ name: string; status: string; startDate: string; endDate: string }>): Sprint {
    const db = getDb()
    const keyMap: Record<string, string> = { startDate: 'start_date', endDate: 'end_date' }
    const mapped: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(data)) mapped[keyMap[k] ?? k] = v
    const fields = Object.keys(mapped).map((k) => `${k} = ?`).join(', ')
    db.prepare(`UPDATE sprints SET ${fields} WHERE id = ?`).run(...Object.values(mapped), id)
    return db.prepare('SELECT * FROM sprints WHERE id = ?').get(id) as Sprint
  },
  delete(id: number): void {
    getDb().prepare('DELETE FROM sprints WHERE id = ?').run(id)
  },
  assignTask(sprintId: number, taskId: number): void {
    const db = getDb()
    db.prepare('INSERT OR IGNORE INTO sprint_tasks (sprint_id, task_id) VALUES (?, ?)').run(sprintId, taskId)
    db.prepare("UPDATE tasks SET sprint_id = ?, updated_at = datetime('now') WHERE id = ?").run(sprintId, taskId)
  },
  removeTask(sprintId: number, taskId: number): void {
    const db = getDb()
    db.prepare('DELETE FROM sprint_tasks WHERE sprint_id = ? AND task_id = ?').run(sprintId, taskId)
    db.prepare("UPDATE tasks SET sprint_id = NULL, updated_at = datetime('now') WHERE id = ?").run(taskId)
  },
}
