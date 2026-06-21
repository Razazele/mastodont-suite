import { create } from 'zustand'
import type { Board, Column, Task, Sprint, Label, GitHubUser, View } from '../types'

interface AppState {
  // Navigation
  currentView: View
  currentBoardId: number | null
  selectedTaskId: number | null

  // Data
  boards: Board[]
  columns: Column[]
  tasks: Task[]
  sprints: Sprint[]
  labels: Label[]

  // Auth
  githubUser: GitHubUser | null

  // UI
  isLoading: boolean
  searchQuery: string
  isSidebarCollapsed: boolean

  // Sync
  isSyncing: boolean
  lastSyncedAt: string | null

  // Actions
  setView: (view: View) => void
  setCurrentBoard: (id: number | null) => void
  setSelectedTask: (id: number | null) => void
  setSearchQuery: (q: string) => void
  setSidebarCollapsed: (v: boolean) => void
  setGitHubUser: (user: GitHubUser | null) => void
  setSyncing: (v: boolean) => void

  // Board actions
  loadBoards: () => Promise<void>
  createBoard: (data: { name: string; description?: string }) => Promise<Board>
  deleteBoard: (id: number) => Promise<void>

  // Column actions
  loadColumns: (boardId: number) => Promise<void>
  createColumn: (data: { boardId: number; name: string; color?: string }) => Promise<void>
  deleteColumn: (id: number) => Promise<void>
  reorderColumns: (boardId: number, columnIds: number[]) => Promise<void>

  // Task actions
  loadTasks: (boardId: number) => Promise<void>
  createTask: (data: { columnId: number; title: string; description?: string }) => Promise<Task>
  updateTask: (id: number, data: Partial<Task>) => Promise<void>
  deleteTask: (id: number) => Promise<void>
  moveTask: (taskId: number, columnId: number, position: number) => Promise<void>

  // Sprint actions
  loadSprints: (boardId: number) => Promise<void>
  createSprint: (data: { boardId: number; name: string; startDate?: string; endDate?: string }) => Promise<void>

  // Label actions
  loadLabels: () => Promise<void>

  // Load all data for a board
  loadBoard: (boardId: number) => Promise<void>
}

export const useAppStore = create<AppState>((set, get) => ({
  currentView: 'board',
  currentBoardId: null,
  selectedTaskId: null,
  boards: [],
  columns: [],
  tasks: [],
  sprints: [],
  labels: [],
  githubUser: null,
  isLoading: false,
  searchQuery: '',
  isSidebarCollapsed: false,
  isSyncing: false,
  lastSyncedAt: null,

  setView: (view) => set({ currentView: view }),
  setCurrentBoard: (id) => set({ currentBoardId: id }),
  setSelectedTask: (id) => set({ selectedTaskId: id }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setSidebarCollapsed: (v) => set({ isSidebarCollapsed: v }),
  setGitHubUser: (user) => set({ githubUser: user }),
  setSyncing: (v) => set({ isSyncing: v }),

  loadBoards: async () => {
    const boards = await window.electronAPI.boards.getAll()
    set({ boards })
    // Auto-select first board
    if (boards.length > 0 && !get().currentBoardId) {
      get().loadBoard(boards[0].id)
    }
  },

  createBoard: async (data) => {
    const board = await window.electronAPI.boards.create(data)
    set((s) => ({ boards: [board, ...s.boards] }))
    get().loadBoard(board.id)
    return board
  },

  deleteBoard: async (id) => {
    await window.electronAPI.boards.delete(id)
    set((s) => {
      const boards = s.boards.filter((b) => b.id !== id)
      return {
        boards,
        currentBoardId: boards[0]?.id ?? null,
        columns: [],
        tasks: [],
      }
    })
  },

  loadColumns: async (boardId) => {
    const columns = await window.electronAPI.columns.getByBoard(boardId)
    set({ columns })
  },

  createColumn: async (data) => {
    const column = await window.electronAPI.columns.create(data)
    set((s) => ({ columns: [...s.columns, column] }))
  },

  deleteColumn: async (id) => {
    await window.electronAPI.columns.delete(id)
    set((s) => ({
      columns: s.columns.filter((c) => c.id !== id),
      tasks: s.tasks.filter((t) => t.column_id !== id),
    }))
  },

  reorderColumns: async (boardId, columnIds) => {
    await window.electronAPI.columns.reorder(boardId, columnIds)
    set((s) => {
      const reordered = columnIds
        .map((id, idx) => {
          const col = s.columns.find((c) => c.id === id)!
          return { ...col, position: idx }
        })
        .filter(Boolean)
      return { columns: reordered }
    })
  },

  loadTasks: async (boardId) => {
    const tasks = await window.electronAPI.tasks.getByBoard(boardId)
    set({ tasks })
  },

  createTask: async (data) => {
    const task = await window.electronAPI.tasks.create(data)
    set((s) => ({ tasks: [...s.tasks, task] }))
    return task
  },

  updateTask: async (id, data) => {
    const updated = await window.electronAPI.tasks.update(id, data)
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...updated } : t)),
    }))
  },

  deleteTask: async (id) => {
    await window.electronAPI.tasks.delete(id)
    set((s) => ({
      tasks: s.tasks.filter((t) => t.id !== id),
      selectedTaskId: s.selectedTaskId === id ? null : s.selectedTaskId,
    }))
  },

  moveTask: async (taskId, columnId, position) => {
    await window.electronAPI.tasks.move(taskId, columnId, position)
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === taskId ? { ...t, column_id: columnId, position } : t
      ),
    }))
  },

  loadSprints: async (boardId) => {
    const sprints = await window.electronAPI.sprints.getByBoard(boardId)
    set({ sprints })
  },

  createSprint: async (data) => {
    const sprint = await window.electronAPI.sprints.create(data)
    set((s) => ({ sprints: [...s.sprints, sprint] }))
  },

  loadLabels: async () => {
    const labels = await window.electronAPI.labels.getAll()
    set({ labels })
  },

  loadBoard: async (boardId) => {
    set({ isLoading: true, currentBoardId: boardId })
    await Promise.all([
      get().loadColumns(boardId),
      get().loadTasks(boardId),
      get().loadSprints(boardId),
      get().loadLabels(),
    ])
    set({ isLoading: false })
  },
}))
