import { useEffect, useState } from 'react'
import {
  X, Github, Calendar, Flag, Hash, User, Trash2,
  ExternalLink, Plus, Check, Loader2,
} from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import type { Task, Subtask, Label } from '../../types'
import { format, parseISO } from 'date-fns'
import './TaskDetailModal.css'

const PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const
const PRIORITY_COLORS: Record<string, string> = {
  urgent: 'var(--priority-urgent)',
  high: 'var(--priority-high)',
  medium: 'var(--priority-medium)',
  low: 'var(--priority-low)',
}

export default function TaskDetailModal() {
  const { selectedTaskId, tasks, columns, labels, updateTask, deleteTask, setSelectedTask } =
    useAppStore()

  const task = tasks.find((t) => t.id === selectedTaskId)

  const [subtasks, setSubtasks] = useState<Subtask[]>([])
  const [newSubtask, setNewSubtask] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editTitle, setEditTitle] = useState('')
  const [editDesc, setEditDesc] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!task) return
    setEditTitle(task.title)
    setEditDesc(task.description ?? '')
    loadSubtasks(task.id)
  }, [task?.id])

  const loadSubtasks = async (taskId: number) => {
    const subs = await window.electronAPI.subtasks.getByTask(taskId)
    setSubtasks(subs)
  }

  const handleSave = async () => {
    if (!task) return
    setIsSaving(true)
    await updateTask(task.id, { title: editTitle, description: editDesc })
    setIsEditing(false)
    setIsSaving(false)
  }

  const handleFieldUpdate = async (field: Partial<Task>) => {
    if (!task) return
    await updateTask(task.id, field)
  }

  const handleAddSubtask = async () => {
    if (!task || !newSubtask.trim()) return
    const sub = await window.electronAPI.subtasks.create({ taskId: task.id, title: newSubtask.trim() })
    setSubtasks((s) => [...s, sub])
    setNewSubtask('')
  }

  const handleToggleSubtask = async (sub: Subtask) => {
    const updated = await window.electronAPI.subtasks.update(sub.id, { completed: !sub.completed })
    setSubtasks((s) => s.map((x) => (x.id === sub.id ? updated : x)))
  }

  const handleDeleteSubtask = async (id: number) => {
    await window.electronAPI.subtasks.delete(id)
    setSubtasks((s) => s.filter((x) => x.id !== id))
  }

  const handleToggleLabel = async (label: Label) => {
    if (!task) return
    const hasLabel = task.labels?.some((l) => l.id === label.id)
    if (hasLabel) {
      await window.electronAPI.labels.removeFromTask(task.id, label.id)
    } else {
      await window.electronAPI.labels.assignToTask(task.id, label.id)
    }
    await updateTask(task.id, {}) // re-fetch
    const fresh = await window.electronAPI.tasks.getById(task.id)
    await updateTask(task.id, fresh)
  }

  const handleDelete = async () => {
    if (!task) return
    if (!confirm(`Delete "${task.title}"?`)) return
    await deleteTask(task.id)
    setSelectedTask(null)
  }

  if (!task) return null

  const column = columns.find((c) => c.id === task.column_id)
  const completedSubtasks = subtasks.filter((s) => s.completed).length

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setSelectedTask(null)}>
      <div className="modal task-detail-modal animate-scaleIn">
        {/* Header */}
        <div className="task-detail-header">
          <div className="flex items-center gap-3">
            <span
              className="task-detail-col-badge"
              style={{ background: `${column?.color}22`, color: column?.color, border: `1px solid ${column?.color}44` }}
            >
              {column?.name ?? 'No column'}
            </span>
            {task.github_issue_number && (
              <a
                href={task.github_issue_url ?? '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="task-detail-github-link"
                onClick={(e) => { e.preventDefault(); window.open(task.github_issue_url ?? '', '_blank') }}
              >
                <Github size={13} />
                <span>#{task.github_issue_number}</span>
                <ExternalLink size={11} />
              </a>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button className="btn btn-danger btn-sm" onClick={handleDelete}>
              <Trash2 size={13} />
            </button>
            <button className="btn btn-ghost btn-icon" onClick={() => setSelectedTask(null)}>
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="task-detail-body">
          {/* Left: main content */}
          <div className="task-detail-main">
            {/* Title */}
            {isEditing ? (
              <input
                className="input task-detail-title-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                autoFocus
              />
            ) : (
              <h1
                className="task-detail-title"
                onClick={() => setIsEditing(true)}
                title="Click to edit"
              >
                {task.title}
              </h1>
            )}

            {/* Description */}
            <div className="task-detail-section">
              <label className="task-detail-label">Description</label>
              {isEditing ? (
                <textarea
                  className="input select-text"
                  style={{ minHeight: 120 }}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder="Add a description..."
                />
              ) : (
                <div
                  className={`task-detail-desc ${!task.description ? 'task-detail-desc--empty' : ''}`}
                  onClick={() => setIsEditing(true)}
                >
                  {task.description || 'Add a description…'}
                </div>
              )}
            </div>

            {isEditing && (
              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={isSaving}>
                  {isSaving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
                  Save
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setIsEditing(false)}>
                  Cancel
                </button>
              </div>
            )}

            {/* Subtasks */}
            <div className="task-detail-section">
              <div className="flex items-center justify-between">
                <label className="task-detail-label">
                  Subtasks
                  {subtasks.length > 0 && (
                    <span className="task-detail-progress">
                      {completedSubtasks}/{subtasks.length}
                    </span>
                  )}
                </label>
              </div>

              {subtasks.length > 0 && (
                <div className="task-detail-progress-bar">
                  <div
                    className="task-detail-progress-fill"
                    style={{ width: `${(completedSubtasks / subtasks.length) * 100}%` }}
                  />
                </div>
              )}

              <div className="task-detail-subtasks">
                {subtasks.map((sub) => (
                  <div key={sub.id} className="subtask-item">
                    <button
                      className={`subtask-check ${sub.completed ? 'subtask-check--done' : ''}`}
                      onClick={() => handleToggleSubtask(sub)}
                    >
                      {sub.completed && <Check size={10} />}
                    </button>
                    <span className={`subtask-title ${sub.completed ? 'subtask-title--done' : ''}`}>
                      {sub.title}
                    </span>
                    <button
                      className="subtask-delete"
                      onClick={() => handleDeleteSubtask(sub.id)}
                    >
                      <X size={11} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="subtask-add-wrap">
                <input
                  className="input"
                  style={{ fontSize: 12 }}
                  placeholder="Add subtask..."
                  value={newSubtask}
                  onChange={(e) => setNewSubtask(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddSubtask()
                  }}
                />
                <button className="btn btn-ghost btn-icon" onClick={handleAddSubtask}>
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Labels */}
            <div className="task-detail-section">
              <label className="task-detail-label">Labels</label>
              <div className="task-detail-labels">
                {labels.map((label) => {
                  const active = task.labels?.some((l) => l.id === label.id)
                  return (
                    <button
                      key={label.id}
                      className={`label-toggle ${active ? 'label-toggle--active' : ''}`}
                      style={{
                        '--label-color': label.color,
                        background: active ? `${label.color}22` : 'var(--bg-elevated)',
                        color: active ? label.color : 'var(--text-muted)',
                        borderColor: active ? `${label.color}44` : 'var(--border-subtle)',
                      } as React.CSSProperties}
                      onClick={() => handleToggleLabel(label)}
                    >
                      {label.name}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right: metadata sidebar */}
          <div className="task-detail-meta">
            {/* Priority */}
            <div className="meta-field">
              <label className="meta-label">
                <Flag size={12} /> Priority
              </label>
              <div className="meta-options">
                {PRIORITIES.map((p) => (
                  <button
                    key={p}
                    className={`meta-option ${task.priority === p ? 'meta-option--active' : ''}`}
                    style={{ '--opt-color': PRIORITY_COLORS[p] } as React.CSSProperties}
                    onClick={() => handleFieldUpdate({ priority: p })}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Column */}
            <div className="meta-field">
              <label className="meta-label">
                <Hash size={12} /> Status
              </label>
              <select
                className="meta-select"
                value={task.column_id}
                onChange={(e) => handleFieldUpdate({ column_id: parseInt(e.target.value) })}
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>{col.name}</option>
                ))}
              </select>
            </div>

            {/* Story points */}
            <div className="meta-field">
              <label className="meta-label">
                <Hash size={12} /> Story Points
              </label>
              <input
                type="number"
                className="input"
                style={{ fontSize: 12 }}
                value={task.story_points ?? ''}
                min={0}
                max={100}
                placeholder="—"
                onChange={(e) =>
                  handleFieldUpdate({ story_points: e.target.value ? parseInt(e.target.value) : null })
                }
              />
            </div>

            {/* Due date */}
            <div className="meta-field">
              <label className="meta-label">
                <Calendar size={12} /> Due Date
              </label>
              <input
                type="date"
                className="input"
                style={{ fontSize: 12 }}
                value={task.due_date ?? ''}
                onChange={(e) => handleFieldUpdate({ due_date: e.target.value || null })}
              />
            </div>

            {/* Assignee */}
            <div className="meta-field">
              <label className="meta-label">
                <User size={12} /> Assignee
              </label>
              <input
                className="input"
                style={{ fontSize: 12 }}
                placeholder="Username..."
                value={task.assignee ?? ''}
                onChange={(e) => handleFieldUpdate({ assignee: e.target.value || null })}
              />
            </div>

            {/* Timestamps */}
            <div className="meta-timestamps">
              <div className="meta-ts">
                Created {format(parseISO(task.created_at), 'MMM d, yyyy')}
              </div>
              <div className="meta-ts">
                Updated {format(parseISO(task.updated_at), 'MMM d, HH:mm')}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
