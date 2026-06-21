import { useState } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Plus, MoreHorizontal, Trash2, Edit2, Check } from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import type { Column, Task } from '../../types'
import TaskCard from '../TaskCard/TaskCard'
import './BoardColumn.css'

interface Props {
  column: Column
  tasks: Task[]
}

export default function BoardColumn({ column, tasks }: Props) {
  const { createTask, deleteColumn } = useAppStore()

  const [isAddingTask, setIsAddingTask] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [showMenu, setShowMenu] = useState(false)
  const [isEditingName, setIsEditingName] = useState(false)
  const [editedName, setEditedName] = useState(column.name)

  const { setNodeRef, isOver } = useDroppable({ id: `col-${column.id}` })

  const handleAddTask = async () => {
    if (!newTaskTitle.trim()) return
    await createTask({ columnId: column.id, title: newTaskTitle.trim() })
    setNewTaskTitle('')
    setIsAddingTask(false)
  }

  const handleRenameColumn = async () => {
    if (!editedName.trim()) return
    await window.electronAPI.columns.update(column.id, { name: editedName.trim() })
    setIsEditingName(false)
  }

  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 }
  const sortedTasks = [...tasks].sort(
    (a, b) => (priorityOrder[a.priority] ?? 2) - (priorityOrder[b.priority] ?? 2)
  )

  return (
    <div
      ref={setNodeRef}
      className={`board-column ${isOver ? 'board-column--over' : ''}`}
      style={{ '--col-color': column.color } as React.CSSProperties}
    >
      {/* Column header */}
      <div className="board-column-header">
        <div className="board-column-title-wrap">
          <span className="board-column-dot" style={{ background: column.color }} />
          {isEditingName ? (
            <input
              className="board-column-name-input"
              value={editedName}
              onChange={(e) => setEditedName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRenameColumn()
                if (e.key === 'Escape') setIsEditingName(false)
              }}
              autoFocus
            />
          ) : (
            <h3 className="board-column-name">{column.name}</h3>
          )}
          <span className="board-column-count">{tasks.length}</span>
        </div>

        <div className="board-column-actions">
          <button
            className="btn btn-ghost btn-icon"
            style={{ width: 26, height: 26 }}
            onClick={() => setIsAddingTask(true)}
            data-tooltip="Add task"
          >
            <Plus size={13} />
          </button>
          <div className="col-menu-wrap">
            <button
              className="btn btn-ghost btn-icon"
              style={{ width: 26, height: 26 }}
              onClick={() => setShowMenu((v) => !v)}
            >
              <MoreHorizontal size={13} />
            </button>
            {showMenu && (
              <div className="col-menu" onMouseLeave={() => setShowMenu(false)}>
                <button
                  className="col-menu-item"
                  onClick={() => { setIsEditingName(true); setShowMenu(false) }}
                >
                  <Edit2 size={13} /> Rename
                </button>
                <button
                  className="col-menu-item col-menu-item--danger"
                  onClick={() => {
                    if (confirm(`Delete "${column.name}" and all its tasks?`)) {
                      deleteColumn(column.id)
                    }
                    setShowMenu(false)
                  }}
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tasks list */}
      <SortableContext items={sortedTasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <div className="board-column-tasks">
          {sortedTasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}

          {sortedTasks.length === 0 && !isAddingTask && (
            <div className="board-column-empty">
              Drop tasks here
            </div>
          )}
        </div>
      </SortableContext>

      {/* Add task form */}
      {isAddingTask ? (
        <div className="board-column-add-task">
          <textarea
            className="input"
            style={{ minHeight: 60, fontSize: 13 }}
            placeholder="Task title..."
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleAddTask()
              }
              if (e.key === 'Escape') {
                setIsAddingTask(false)
                setNewTaskTitle('')
              }
            }}
            autoFocus
          />
          <div className="flex gap-2" style={{ marginTop: 6 }}>
            <button className="btn btn-primary btn-sm" onClick={handleAddTask}>
              <Check size={12} /> Add
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => { setIsAddingTask(false); setNewTaskTitle('') }}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          className="board-column-add-btn"
          onClick={() => setIsAddingTask(true)}
        >
          <Plus size={13} />
          Add task
        </button>
      )}
    </div>
  )
}
