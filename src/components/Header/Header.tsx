import { useState } from 'react'
import { Search, Minus, Square, X, RefreshCw, Github } from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import './Header.css'

export default function Header() {
  const {
    boards, currentBoardId, currentView, searchQuery,
    setSearchQuery, isSyncing, setSyncing, setGitHubUser, githubUser,
  } = useAppStore()

  const currentBoard = boards.find((b) => b.id === currentBoardId)
  const [syncMessage, setSyncMessage] = useState<string | null>(null)

  const viewLabels: Record<string, string> = {
    board: 'Board',
    backlog: 'Backlog',
    sprints: 'Sprints',
    settings: 'Settings',
  }

  const handleSync = async () => {
    if (!currentBoard?.github_repo || !githubUser) return
    setSyncing(true)
    setSyncMessage(null)
    try {
      const result = await window.electronAPI.sync.syncToGitHub(
        currentBoard.id,
        currentBoard.github_repo
      )
      setSyncMessage(`↑ ${result.created} created, ${result.updated} updated`)
      setTimeout(() => setSyncMessage(null), 4000)
    } catch (err) {
      setSyncMessage('Sync failed')
      setTimeout(() => setSyncMessage(null), 3000)
    } finally {
      setSyncing(false)
    }
  }

  const handleLogout = async () => {
    await window.electronAPI.auth.logout()
    setGitHubUser(null)
  }

  return (
    <header className="header">
      {/* Left: breadcrumb */}
      <div className="header-left">
        <span className="header-breadcrumb-main">
          {currentBoard?.name ?? 'Mastodont Suite'}
        </span>
        {currentBoard && (
          <>
            <span className="header-breadcrumb-sep">/</span>
            <span className="header-breadcrumb-sub">{viewLabels[currentView]}</span>
          </>
        )}
      </div>

      {/* Center: search */}
      <div className="header-search-wrap">
        <Search size={14} className="header-search-icon" />
        <input
          className="header-search"
          placeholder="Search tasks..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        {searchQuery && (
          <button
            className="header-search-clear"
            onClick={() => setSearchQuery('')}
          >
            <X size={12} />
          </button>
        )}
      </div>

      {/* Right: actions */}
      <div className="header-right">
        {syncMessage && (
          <span className="header-sync-msg">{syncMessage}</span>
        )}

        {githubUser && currentBoard?.github_repo && (
          <button
            className={`btn btn-secondary btn-sm ${isSyncing ? 'disabled' : ''}`}
            onClick={handleSync}
            disabled={isSyncing}
          >
            <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
            {isSyncing ? 'Syncing…' : 'Sync'}
          </button>
        )}

        {githubUser ? (
          <div className="header-user-menu">
            <img
              src={githubUser.avatar ?? ''}
              alt={githubUser.login}
              className="header-avatar"
              title={`Signed in as @${githubUser.login}`}
            />
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        ) : (
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => window.electronAPI.auth.loginGitHub()}
          >
            <Github size={14} />
            Sign in
          </button>
        )}

        {/* Window Controls (fallback for non-overlay titlebar) */}
        <div className="header-window-controls">
          <button
            className="wc-btn wc-minimize"
            onClick={() => window.electronAPI.window.minimize()}
          >
            <Minus size={11} />
          </button>
          <button
            className="wc-btn wc-maximize"
            onClick={() => window.electronAPI.window.maximize()}
          >
            <Square size={10} />
          </button>
          <button
            className="wc-btn wc-close"
            onClick={() => window.electronAPI.window.close()}
          >
            <X size={11} />
          </button>
        </div>
      </div>
    </header>
  )
}
