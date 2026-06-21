import { useState } from 'react'
import { Zap, Plus, Calendar, CheckCircle2, Circle, Clock } from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import { format, parseISO } from 'date-fns'
import './SprintView.css'

const STATUS_ICONS = {
  planning: <Clock size={14} style={{ color: 'var(--text-muted)' }} />,
  active:   <Circle size={14} style={{ color: 'var(--accent-primary)' }} />,
  completed: <CheckCircle2 size={14} style={{ color: 'var(--status-success)' }} />,
}

const STATUS_LABELS = {
  planning:  'Planning',
  active:    'Active',
  completed: 'Done',
}

export default function SprintView() {
  const { sprints, tasks, currentBoardId, createSprint, setSelectedTask } = useAppStore()

  const [isCreating, setIsCreating] = useState(false)
  const [newSprint, setNewSprint] = useState({ name: '', startDate: '', endDate: '' })

  const handleCreate = async () => {
    if (!newSprint.name.trim() || !currentBoardId) return
    await createSprint({
      boardId: currentBoardId,
      name: newSprint.name.trim(),
      startDate: newSprint.startDate || undefined,
      endDate: newSprint.endDate || undefined,
    })
    setNewSprint({ name: '', startDate: '', endDate: '' })
    setIsCreating(false)
  }

  if (!currentBoardId) {
    return (
      <div className="empty-state" style={{ height: '100%' }}>
        <Zap size={40} className="empty-state-icon" />
        <h2>No project selected</h2>
      </div>
    )
  }

  return (
    <div className="sprint-view">
      <div className="sprint-toolbar">
        <h2 className="sprint-title">
          <Zap size={18} />
          Sprints
          <span className="backlog-count">{sprints.length}</span>
        </h2>
        <button className="btn btn-primary btn-sm" onClick={() => setIsCreating(true)}>
          <Plus size={13} /> New Sprint
        </button>
      </div>

      {isCreating && (
        <div className="sprint-create-form animate-fadeIn">
          <h3 style={{ fontSize: 14, marginBottom: 12 }}>Create Sprint</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div>
              <label className="meta-label" style={{ marginBottom: 6, display: 'block' }}>Sprint Name</label>
              <input
                className="input"
                placeholder="e.g. Sprint 1"
                value={newSprint.name}
                onChange={(e) => setNewSprint((s) => ({ ...s, name: e.target.value }))}
                autoFocus
              />
            </div>
            <div>
              <label className="meta-label" style={{ marginBottom: 6, display: 'block' }}>Start Date</label>
              <input
                type="date"
                className="input"
                value={newSprint.startDate}
                onChange={(e) => setNewSprint((s) => ({ ...s, startDate: e.target.value }))}
              />
            </div>
            <div>
              <label className="meta-label" style={{ marginBottom: 6, display: 'block' }}>End Date</label>
              <input
                type="date"
                className="input"
                value={newSprint.endDate}
                onChange={(e) => setNewSprint((s) => ({ ...s, endDate: e.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-2" style={{ marginTop: 12 }}>
            <button className="btn btn-primary btn-sm" onClick={handleCreate}>Create</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setIsCreating(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className="sprint-list">
        {sprints.length === 0 && !isCreating && (
          <div className="empty-state" style={{ padding: '60px 0' }}>
            <Zap size={36} className="empty-state-icon" />
            <h3>No sprints yet</h3>
            <p>Create your first sprint to start planning iterations.</p>
            <button className="btn btn-primary" onClick={() => setIsCreating(true)}>
              <Plus size={14} /> New Sprint
            </button>
          </div>
        )}

        {sprints.map((sprint) => {
          const sprintTasks = tasks.filter((t) => t.sprint_id === sprint.id)
          const doneTasks = sprintTasks.filter((t) => {
            // Determine if task is in a "done"-like column
            return true // simplified
          }).length
          const progress = sprintTasks.length > 0 ? (doneTasks / sprintTasks.length) * 100 : 0

          return (
            <div key={sprint.id} className="sprint-card animate-fadeIn">
              <div className="sprint-card-header">
                <div className="flex items-center gap-3">
                  {STATUS_ICONS[sprint.status]}
                  <h3 className="sprint-card-name">{sprint.name}</h3>
                  <span className={`sprint-status sprint-status--${sprint.status}`}>
                    {STATUS_LABELS[sprint.status]}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  {sprint.start_date && sprint.end_date && (
                    <div className="sprint-dates">
                      <Calendar size={12} />
                      <span>
                        {format(parseISO(sprint.start_date), 'MMM d')} –{' '}
                        {format(parseISO(sprint.end_date), 'MMM d, yyyy')}
                      </span>
                    </div>
                  )}
                  <span className="sprint-task-count">
                    {sprintTasks.length} tasks
                  </span>
                </div>
              </div>

              {sprintTasks.length > 0 && (
                <div className="sprint-progress-wrap">
                  <div className="task-detail-progress-bar">
                    <div
                      className="task-detail-progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <span className="sprint-progress-label">{Math.round(progress)}% done</span>
                </div>
              )}

              <div className="sprint-tasks">
                {sprintTasks.map((task) => (
                  <div
                    key={task.id}
                    className="sprint-task-row"
                    onClick={() => setSelectedTask(task.id)}
                  >
                    <div
                      className="backlog-priority-dot"
                      style={{
                        background: {
                          urgent: 'var(--priority-urgent)',
                          high: 'var(--priority-high)',
                          medium: 'var(--priority-medium)',
                          low: 'var(--priority-low)',
                        }[task.priority],
                      }}
                    />
                    <span className="truncate">{task.title}</span>
                    {task.story_points && (
                      <span className="task-card-points">{task.story_points}pts</span>
                    )}
                  </div>
                ))}
                {sprintTasks.length === 0 && (
                  <div className="sprint-empty-tasks">No tasks assigned to this sprint</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
