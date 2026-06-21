import { useEffect } from 'react'
import { useAppStore } from './stores/appStore'
import Sidebar from './components/Sidebar/Sidebar'
import Header from './components/Header/Header'
import BoardView from './components/Board/BoardView'
import BacklogView from './components/Backlog/BacklogView'
import SprintView from './components/Sprint/SprintView'
import SettingsView from './components/Settings/SettingsView'
import TaskDetailModal from './components/TaskDetail/TaskDetailModal'

export default function App() {
  const { currentView, selectedTaskId, loadBoards, setGitHubUser } = useAppStore()

  useEffect(() => {
    // Load initial data
    loadBoards()

    // Check for stored GitHub user
    window.electronAPI.auth.getUser().then((user) => {
      if (user) setGitHubUser(user)
    })

    // Listen for OAuth callbacks
    window.electronAPI.auth.onOAuthCallback((url: string) => {
      // @ts-ignore — IPC handler
      window.electronAPI.auth.handleCallback?.(url)
    })
  }, [])

  const renderView = () => {
    switch (currentView) {
      case 'board':    return <BoardView />
      case 'backlog':  return <BacklogView />
      case 'sprints':  return <SprintView />
      case 'settings': return <SettingsView />
      default:         return <BoardView />
    }
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="app-main">
        <Header />
        <div style={{ flex: 1, overflow: 'hidden' }}>
          {renderView()}
        </div>
      </div>
      {selectedTaskId && <TaskDetailModal />}
    </div>
  )
}
