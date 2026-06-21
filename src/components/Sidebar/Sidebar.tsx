import { useState } from 'react'
import {
  LayoutDashboard, ListTodo, Zap, Settings, Plus, ChevronDown,
  ChevronRight, Trash2, Github, Circle, PanelLeftClose, PanelLeft
} from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import type { View } from '../../types'
import './Sidebar.css'

export default function Sidebar() {
  const {
    boards, currentBoardId, currentView, isSidebarCollapsed,
    setView, setCurrentBoard, loadBoard, createBoard, deleteBoard,
    setSidebarCollapsed, githubUser,
  } = useAppStore()

  const [isCreatingBoard, setIsCreatingBoard] = useState(false)
  const [newBoardName, setNewBoardName] = useState('')
  const [boardsExpanded, setBoardsExpanded] = useState(true)

  const navItems: { id: View; label: string; icon: React.ReactNode }[] = [
    { id: 'board',    label: 'Board',    icon: <LayoutDashboard size={16} /> },
    { id: 'backlog',  label: 'Backlog',  icon: <ListTodo size={16} /> },
    { id: 'sprints',  label: 'Sprints',  icon: <Zap size={16} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={16} /> },
  ]

  const handleCreateBoard = async () => {
    if (!newBoardName.trim()) return
    await createBoard({ name: newBoardName.trim() })
    setNewBoardName('')
    setIsCreatingBoard(false)
  }

  const handleSelectBoard = (id: number) => {
    setCurrentBoard(id)
    loadBoard(id)
    setView('board')
  }

  if (isSidebarCollapsed) {
    return (
      <aside className="sidebar sidebar--collapsed">
        <button
          className="sidebar-toggle-btn"
          onClick={() => setSidebarCollapsed(false)}
          data-tooltip="Expand sidebar"
        >
          <PanelLeft size={16} />
        </button>
        {navItems.slice(0, 3).map((item) => (
          <button
            key={item.id}
            className={`sidebar-icon-btn ${currentView === item.id ? 'active' : ''}`}
            onClick={() => setView(item.id)}
            data-tooltip={item.label}
          >
            {item.icon}
          </button>
        ))}
      </aside>
    )
  }

  return (
    <aside className="sidebar animate-slideIn">
      {/* Logo / Brand */}
      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <span className="sidebar-logo-icon">🦣</span>
          <div>
            <div className="sidebar-logo-title">Mastodont</div>
            <div className="sidebar-logo-sub">Suite</div>
          </div>
        </div>
        <button
          className="btn btn-ghost btn-icon"
          onClick={() => setSidebarCollapsed(true)}
          data-tooltip="Collapse"
        >
          <PanelLeftClose size={15} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`sidebar-nav-item ${currentView === item.id ? 'active' : ''}`}
            onClick={() => setView(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="divider" />

      {/* Boards */}
      <div className="sidebar-section">
        <div className="sidebar-section-header">
          <button
            className="sidebar-section-toggle"
            onClick={() => setBoardsExpanded((v) => !v)}
          >
            {boardsExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            <span>Projects</span>
          </button>
          <button
            className="btn btn-ghost btn-icon"
            style={{ width: 24, height: 24 }}
            onClick={() => setIsCreatingBoard(true)}
            data-tooltip="New project"
          >
            <Plus size={13} />
          </button>
        </div>

        {boardsExpanded && (
          <div className="sidebar-boards">
            {isCreatingBoard && (
              <div className="sidebar-board-create">
                <input
                  className="input"
                  style={{ fontSize: 12, padding: '4px 8px' }}
                  placeholder="Project name..."
                  value={newBoardName}
                  onChange={(e) => setNewBoardName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateBoard()
                    if (e.key === 'Escape') setIsCreatingBoard(false)
                  }}
                  autoFocus
                />
              </div>
            )}

            {boards.map((board) => (
              <div
                key={board.id}
                className={`sidebar-board-item ${currentBoardId === board.id ? 'active' : ''}`}
                onClick={() => handleSelectBoard(board.id)}
              >
                <span className="sidebar-board-dot" />
                <span className="truncate">{board.name}</span>
                {board.github_repo && (
                  <Github size={11} style={{ marginLeft: 'auto', flexShrink: 0, color: 'var(--text-muted)' }} />
                )}
                <button
                  className="sidebar-board-delete"
                  onClick={(e) => {
                    e.stopPropagation()
                    if (confirm(`Delete "${board.name}"?`)) deleteBoard(board.id)
                  }}
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}

            {boards.length === 0 && !isCreatingBoard && (
              <div className="text-muted text-sm" style={{ padding: '4px 8px' }}>
                No projects yet
              </div>
            )}
          </div>
        )}
      </div>

      {/* User Account */}
      <div className="sidebar-footer">
        {githubUser ? (
          <div className="sidebar-user">
            <img
              src={githubUser.avatar ?? ''}
              alt={githubUser.login}
              className="sidebar-avatar"
            />
            <div className="min-w-0">
              <div className="truncate" style={{ fontSize: 12, fontWeight: 500 }}>
                {githubUser.name ?? githubUser.login}
              </div>
              <div className="truncate text-muted text-sm">@{githubUser.login}</div>
            </div>
            <Circle
              size={7}
              fill="var(--status-success)"
              color="var(--status-success)"
              style={{ flexShrink: 0 }}
            />
          </div>
        ) : (
          <button
            className="sidebar-github-btn"
            onClick={() => window.electronAPI.auth.loginGitHub()}
          >
            <Github size={15} />
            <span>Connect GitHub</span>
          </button>
        )}
      </div>
    </aside>
  )
}
