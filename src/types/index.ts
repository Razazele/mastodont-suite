// Global types for Mastodont Suite renderer process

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

export interface Label {
  id: number
  name: string
  color: string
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

export interface Sprint {
  id: number
  board_id: number
  name: string
  status: 'planning' | 'active' | 'completed'
  start_date: string | null
  end_date: string | null
  created_at: string
}

export interface GitHubUser {
  login: string
  name: string | null
  avatar: string | null
}

export interface SyncResult {
  created: number
  updated: number
  errors: number
}

export type Priority = 'low' | 'medium' | 'high' | 'urgent'
export type SprintStatus = 'planning' | 'active' | 'completed'
export type View = 'board' | 'backlog' | 'sprints' | 'settings'

// Extend the global Window interface for Electron IPC
declare global {
  interface Window {
    electronAPI: {
      window: {
        minimize: () => void
        maximize: () => void
        close: () => void
      }
      boards: {
        getAll: () => Promise<Board[]>
        create: (data: { name: string; description?: string }) => Promise<Board>
        update: (id: number, data: Partial<{ name: string; description: string }>) => Promise<Board>
        delete: (id: number) => Promise<void>
      }
      columns: {
        getByBoard: (boardId: number) => Promise<Column[]>
        create: (data: { boardId: number; name: string; color?: string }) => Promise<Column>
        update: (id: number, data: Partial<{ name: string; color: string; position: number }>) => Promise<Column>
        delete: (id: number) => Promise<void>
        reorder: (boardId: number, columnIds: number[]) => Promise<void>
      }
      tasks: {
        getByBoard: (boardId: number) => Promise<Task[]>
        getById: (id: number) => Promise<Task>
        create: (data: Partial<Task> & { columnId: number; title: string }) => Promise<Task>
        update: (id: number, data: Partial<Task>) => Promise<Task>
        delete: (id: number) => Promise<void>
        move: (taskId: number, columnId: number, position: number) => Promise<void>
        search: (query: string) => Promise<Task[]>
      }
      subtasks: {
        getByTask: (taskId: number) => Promise<Subtask[]>
        create: (data: { taskId: number; title: string }) => Promise<Subtask>
        update: (id: number, data: Partial<Subtask>) => Promise<Subtask>
        delete: (id: number) => Promise<void>
      }
      labels: {
        getAll: () => Promise<Label[]>
        create: (data: { name: string; color: string }) => Promise<Label>
        delete: (id: number) => Promise<void>
        assignToTask: (taskId: number, labelId: number) => Promise<void>
        removeFromTask: (taskId: number, labelId: number) => Promise<void>
      }
      sprints: {
        getByBoard: (boardId: number) => Promise<Sprint[]>
        create: (data: { boardId: number; name: string; startDate?: string; endDate?: string }) => Promise<Sprint>
        update: (id: number, data: Partial<Sprint>) => Promise<Sprint>
        delete: (id: number) => Promise<void>
        assignTask: (sprintId: number, taskId: number) => Promise<void>
        removeTask: (sprintId: number, taskId: number) => Promise<void>
      }
      auth: {
        loginGitHub: () => Promise<{ status: string; message: string }>
        logout: () => Promise<{ success: boolean }>
        getUser: () => Promise<GitHubUser | null>
        onOAuthCallback: (callback: (url: string) => void) => void
      }
      sync: {
        syncToGitHub: (boardId: number, repoFullName: string) => Promise<SyncResult>
        syncFromGitHub: (boardId: number, repoFullName: string) => Promise<{ imported: number; skipped: number }>
        getStatus: () => Promise<unknown[]>
        listUserRepos: () => Promise<Array<{ fullName: string; name: string; private: boolean }>>
      }
    }
  }
}
