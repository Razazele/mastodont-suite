import { useState } from 'react'
import { Settings, Github, RefreshCw, Download, Upload, Trash2, Check, AlertCircle } from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import './SettingsView.css'

export default function SettingsView() {
  const { githubUser, currentBoardId, boards, setGitHubUser, setSyncing, isSyncing } = useAppStore()
  const currentBoard = boards.find((b) => b.id === currentBoardId)

  const [repos, setRepos] = useState<Array<{ fullName: string; name: string; private: boolean }>>([])
  const [loadingRepos, setLoadingRepos] = useState(false)
  const [selectedRepo, setSelectedRepo] = useState(currentBoard?.github_repo ?? '')
  const [syncResult, setSyncResult] = useState<string | null>(null)
  const [syncError, setSyncError] = useState<string | null>(null)

  const loadRepos = async () => {
    if (!githubUser) return
    setLoadingRepos(true)
    try {
      const list = await window.electronAPI.sync.listUserRepos()
      setRepos(list)
    } catch {
      setSyncError('Failed to load repositories')
    } finally {
      setLoadingRepos(false)
    }
  }

  const handleSyncTo = async () => {
    if (!currentBoardId || !selectedRepo) return
    setSyncing(true)
    setSyncResult(null)
    setSyncError(null)
    try {
      const result = await window.electronAPI.sync.syncToGitHub(currentBoardId, selectedRepo)
      setSyncResult(`✓ Pushed ${result.created} new, updated ${result.updated} tasks to GitHub`)
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Sync failed')
    } finally {
      setSyncing(false)
    }
  }

  const handleSyncFrom = async () => {
    if (!currentBoardId || !selectedRepo) return
    setSyncing(true)
    setSyncResult(null)
    setSyncError(null)
    try {
      const result = await window.electronAPI.sync.syncFromGitHub(currentBoardId, selectedRepo)
      setSyncResult(`✓ Imported ${result.imported} issues (${result.skipped} already existed)`)
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : 'Import failed')
    } finally {
      setSyncing(false)
    }
  }

  const handleLogout = async () => {
    await window.electronAPI.auth.logout()
    setGitHubUser(null)
  }

  return (
    <div className="settings-view">
      <div className="settings-header">
        <h2 className="settings-title">
          <Settings size={18} />
          Settings
        </h2>
      </div>

      <div className="settings-content">
        {/* GitHub Auth */}
        <section className="settings-section">
          <h3 className="settings-section-title">
            <Github size={16} />
            GitHub Account
          </h3>

          {githubUser ? (
            <div className="settings-github-connected">
              <div className="flex items-center gap-3">
                <img
                  src={githubUser.avatar ?? ''}
                  alt={githubUser.login}
                  className="sidebar-avatar"
                  style={{ width: 40, height: 40 }}
                />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {githubUser.name ?? githubUser.login}
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                    @{githubUser.login}
                  </div>
                </div>
                <span className="settings-connected-badge">
                  <Check size={11} /> Connected
                </span>
              </div>
              <button className="btn btn-danger btn-sm" onClick={handleLogout}>
                <Trash2 size={13} /> Disconnect
              </button>
            </div>
          ) : (
            <div className="settings-github-disconnected">
              <p className="text-secondary" style={{ marginBottom: 12, fontSize: 13 }}>
                Connect your GitHub account to sync tasks with Issues and Projects.
              </p>
              <button
                className="btn btn-primary"
                onClick={() => window.electronAPI.auth.loginGitHub()}
              >
                <Github size={15} />
                Sign in with GitHub
              </button>
            </div>
          )}
        </section>

        {/* Sync */}
        {githubUser && currentBoard && (
          <section className="settings-section">
            <h3 className="settings-section-title">
              <RefreshCw size={16} />
              GitHub Sync — {currentBoard.name}
            </h3>

            <div className="settings-field">
              <label className="settings-label">Repository</label>
              <div className="flex gap-2">
                <select
                  className="input"
                  value={selectedRepo}
                  onChange={(e) => setSelectedRepo(e.target.value)}
                  style={{ flex: 1 }}
                >
                  <option value="">Select a repository...</option>
                  {currentBoard.github_repo && (
                    <option value={currentBoard.github_repo}>{currentBoard.github_repo}</option>
                  )}
                  {repos
                    .filter((r) => r.fullName !== currentBoard.github_repo)
                    .map((r) => (
                      <option key={r.fullName} value={r.fullName}>
                        {r.fullName} {r.private ? '🔒' : ''}
                      </option>
                    ))}
                </select>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={loadRepos}
                  disabled={loadingRepos}
                >
                  {loadingRepos ? (
                    <RefreshCw size={13} className="animate-spin" />
                  ) : (
                    <RefreshCw size={13} />
                  )}
                  Load repos
                </button>
              </div>
              <p className="settings-hint">
                Tasks will be synced as GitHub Issues in this repository.
              </p>
            </div>

            {syncResult && (
              <div className="settings-alert settings-alert--success">
                <Check size={14} /> {syncResult}
              </div>
            )}
            {syncError && (
              <div className="settings-alert settings-alert--error">
                <AlertCircle size={14} /> {syncError}
              </div>
            )}

            <div className="flex gap-3" style={{ flexWrap: 'wrap' }}>
              <button
                className="btn btn-primary"
                onClick={handleSyncTo}
                disabled={isSyncing || !selectedRepo}
              >
                {isSyncing ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <Upload size={14} />
                )}
                Push to GitHub
              </button>
              <button
                className="btn btn-secondary"
                onClick={handleSyncFrom}
                disabled={isSyncing || !selectedRepo}
              >
                {isSyncing ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <Download size={14} />
                )}
                Pull from GitHub
              </button>
            </div>
          </section>
        )}

        {/* About */}
        <section className="settings-section settings-section--about">
          <div className="settings-about">
            <span style={{ fontSize: 32 }}>🦣</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>Mastodont Suite</div>
              <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>v1.0.0 — Local-first task manager</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
