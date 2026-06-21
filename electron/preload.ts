import { contextBridge, ipcRenderer } from 'electron'

// Expose a safe, typed API to the renderer via window.electronAPI
contextBridge.exposeInMainWorld('electronAPI', {
  // Window controls
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
  },

  // Boards
  boards: {
    getAll: () => ipcRenderer.invoke('boards:getAll'),
    create: (data: { name: string; description?: string }) =>
      ipcRenderer.invoke('boards:create', data),
    update: (id: number, data: Partial<{ name: string; description: string }>) =>
      ipcRenderer.invoke('boards:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('boards:delete', id),
  },

  // Columns
  columns: {
    getByBoard: (boardId: number) => ipcRenderer.invoke('columns:getByBoard', boardId),
    create: (data: { boardId: number; name: string; color?: string }) =>
      ipcRenderer.invoke('columns:create', data),
    update: (id: number, data: Partial<{ name: string; color: string; position: number }>) =>
      ipcRenderer.invoke('columns:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('columns:delete', id),
    reorder: (boardId: number, columnIds: number[]) =>
      ipcRenderer.invoke('columns:reorder', boardId, columnIds),
  },

  // Tasks
  tasks: {
    getByBoard: (boardId: number) => ipcRenderer.invoke('tasks:getByBoard', boardId),
    getById: (id: number) => ipcRenderer.invoke('tasks:getById', id),
    create: (data: CreateTaskData) => ipcRenderer.invoke('tasks:create', data),
    update: (id: number, data: UpdateTaskData) => ipcRenderer.invoke('tasks:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('tasks:delete', id),
    move: (taskId: number, columnId: number, position: number) =>
      ipcRenderer.invoke('tasks:move', taskId, columnId, position),
    search: (query: string) => ipcRenderer.invoke('tasks:search', query),
  },

  // Subtasks
  subtasks: {
    getByTask: (taskId: number) => ipcRenderer.invoke('subtasks:getByTask', taskId),
    create: (data: { taskId: number; title: string }) =>
      ipcRenderer.invoke('subtasks:create', data),
    update: (id: number, data: Partial<{ title: string; completed: boolean }>) =>
      ipcRenderer.invoke('subtasks:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('subtasks:delete', id),
  },

  // Labels
  labels: {
    getAll: () => ipcRenderer.invoke('labels:getAll'),
    create: (data: { name: string; color: string }) => ipcRenderer.invoke('labels:create', data),
    delete: (id: number) => ipcRenderer.invoke('labels:delete', id),
    assignToTask: (taskId: number, labelId: number) =>
      ipcRenderer.invoke('labels:assignToTask', taskId, labelId),
    removeFromTask: (taskId: number, labelId: number) =>
      ipcRenderer.invoke('labels:removeFromTask', taskId, labelId),
  },

  // Sprints
  sprints: {
    getByBoard: (boardId: number) => ipcRenderer.invoke('sprints:getByBoard', boardId),
    create: (data: { boardId: number; name: string; startDate?: string; endDate?: string }) =>
      ipcRenderer.invoke('sprints:create', data),
    update: (id: number, data: Partial<SprintData>) => ipcRenderer.invoke('sprints:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('sprints:delete', id),
    assignTask: (sprintId: number, taskId: number) =>
      ipcRenderer.invoke('sprints:assignTask', sprintId, taskId),
    removeTask: (sprintId: number, taskId: number) =>
      ipcRenderer.invoke('sprints:removeTask', sprintId, taskId),
  },

  // Auth
  auth: {
    loginGitHub: () => ipcRenderer.invoke('auth:loginGitHub'),
    logout: () => ipcRenderer.invoke('auth:logout'),
    getUser: () => ipcRenderer.invoke('auth:getUser'),
    onOAuthCallback: (callback: (url: string) => void) => {
      ipcRenderer.on('oauth-callback', (_event, url) => callback(url))
    },
  },

  // Sync
  sync: {
    syncToGitHub: (boardId: number, repoFullName: string) =>
      ipcRenderer.invoke('sync:toGitHub', boardId, repoFullName),
    syncFromGitHub: (boardId: number, repoFullName: string) =>
      ipcRenderer.invoke('sync:fromGitHub', boardId, repoFullName),
    getStatus: () => ipcRenderer.invoke('sync:getStatus'),
    listUserRepos: () => ipcRenderer.invoke('sync:listUserRepos'),
  },
})

// Types for preload (duplicated here for context bridge typing)
interface CreateTaskData {
  columnId: number
  title: string
  description?: string
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  storyPoints?: number
  dueDate?: string
  assignee?: string
}

interface UpdateTaskData {
  title?: string
  description?: string
  priority?: 'low' | 'medium' | 'high' | 'urgent'
  storyPoints?: number
  dueDate?: string
  assignee?: string
  columnId?: number
}

interface SprintData {
  name: string
  startDate: string
  endDate: string
  status: 'planning' | 'active' | 'completed'
}
