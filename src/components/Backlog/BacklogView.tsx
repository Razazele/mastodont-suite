import { useState } from 'react'
import { ListTodo, Flag, Calendar, Hash, Search, ArrowUpDown, Plus } from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import type { Task } from '../../types'
import { format, parseISO } from 'date-fns'
import './BacklogView.css'

const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 }
const PRIORITY_COLORS: Record<string, string> = {
  urgent: 'var(--priority-urgent)',
  high: 'var(--priority-high)',
  medium: 'var(--priority-medium)',
  low: 'var(--priority-low)',
}

type SortKey = 'priority' | 'due_date' | 'created_at' | 'title'

export default function BacklogView() {
  const { tasks, columns, createTask, setSelectedTask, currentBoardId, searchQuery } = useAppStore()

  const [sort, setSort] = useState<SortKey>('priority')
  const [sortAsc, setSortAsc] = useState(true)
  const [isAdding, setIsAdding] = useState(false)
  const [newTitle, setNewTitle] = useState('')

  const backlogColumn = columns.find((c) => c.name.toLowerCase() === 'backlog') ?? columns[0]

  const filtered = tasks.filter((t) => {
    if (!searchQuery) return true
    return (
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description?.toLowerCase().includes(searchQuery.toLowerCase())
    )
  })

  const sorted = [...filtered].sort((a, b) => {
    let cmp = 0
    if (sort === 'priority') {
      cmp = (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2)
    } else if (sort === 'due_date') {
      cmp = (a.due_date ?? 'z').localeCompare(b.due_date ?? 'z')
    } else if (sort === 'created_at') {
      cmp = a.created_at.localeCompare(b.created_at)
    } else if (sort === 'title') {
      cmp = a.title.localeCompare(b.title)
    }
    return sortAsc ? cmp : -cmp
  })

  const handleSort = (key: SortKey) => {
    if (sort === key) setSortAsc((v) => !v)
    else { setSort(key); setSortAsc(true) }
  }

  const handleAddTask = async () => {
    if (!newTitle.trim() || !backlogColumn || !currentBoardId) return
    await createTask({ columnId: backlogColumn.id, title: newTitle.trim() })
    setNewTitle('')
    setIsAdding(false)
  }

  if (!currentBoardId) {
    return (
      <div className="empty-state" style={{ height: '100%' }}>
        <ListTodo size={40} className="empty-state-icon" />
        <h2>No project selected</h2>
        <p>Select a project from the sidebar.</p>
      </div>
    )
  }

  return (
    <div className="backlog-view">
      {/* Toolbar */}
      <div className="backlog-toolbar">
        <h2 className="backlog-title">
          <ListTodo size={18} />
          Backlog
          <span className="backlog-count">{sorted.length}</span>
        </h2>
        <div className="flex items-center gap-2">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setIsAdding(true)}
          >
            <Plus size={13} /> Add Task
          </button>
        </div>
      </div>

      {/* Add task form */}
      {isAdding && (
        <div className="backlog-add-form animate-fadeIn">
          <input
            className="input"
            placeholder="Task title..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleAddTask()
              if (e.key === 'Escape') setIsAdding(false)
            }}
            autoFocus
          />
          <div className="flex gap-2" style={{ marginTop: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={handleAddTask}>Add</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setIsAdding(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="backlog-table-wrap">
        <table className="backlog-table">
          <thead>
            <tr>
              <th onClick={() => handleSort('title')} className="sortable">
                <span>Title</span>
                {sort === 'title' && <ArrowUpDown size={12} />}
              </th>
              <th>Status</th>
              <th onClick={() => handleSort('priority')} className="sortable">
                <Flag size={12} />
                <span>Priority</span>
                {sort === 'priority' && <ArrowUpDown size={12} />}
              </th>
              <th onClick={() => handleSort('due_date')} className="sortable">
                <Calendar size={12} />
                <span>Due</span>
                {sort === 'due_date' && <ArrowUpDown size={12} />}
              </th>
              <th>
                <Hash size={12} />
                <span>Points</span>
              </th>
              <th>Labels</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((task) => {
              const col = columns.find((c) => c.id === task.column_id)
              return (
                <tr
                  key={task.id}
                  className="backlog-row animate-fadeIn"
                  onClick={() => setSelectedTask(task.id)}
                >
                  <td className="backlog-cell-title">
                    <div className="backlog-priority-dot" style={{ background: PRIORITY_COLORS[task.priority] }} />
                    <span className="truncate">{task.title}</span>
                  </td>
                  <td>
                    {col && (
                      <span
                        className="backlog-col-badge"
                        style={{
                          background: `${col.color}22`,
                          color: col.color,
                          border: `1px solid ${col.color}33`,
                        }}
                      >
                        {col.name}
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="backlog-priority" style={{ color: PRIORITY_COLORS[task.priority] }}>
                      {task.priority}
                    </span>
                  </td>
                  <td className="text-sm text-muted">
                    {task.due_date ? format(parseISO(task.due_date), 'MMM d') : '—'}
                  </td>
                  <td className="text-sm text-muted">
                    {task.story_points ?? '—'}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      {task.labels?.slice(0, 2).map((l) => (
                        <span
                          key={l.id}
                          className="task-label"
                          style={{ background: `${l.color}22`, color: l.color, border: `1px solid ${l.color}44` }}
                        >
                          {l.name}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {sorted.length === 0 && (
          <div className="empty-state" style={{ padding: '60px 0' }}>
            <ListTodo size={36} className="empty-state-icon" />
            <p>No tasks yet. Add one above!</p>
          </div>
        )}
      </div>
    </div>
  )
}
