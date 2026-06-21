import { useState } from 'react'
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core'
import { Plus, Loader2 } from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import type { Task } from '../../types'
import BoardColumn from './BoardColumn'
import TaskCard from '../TaskCard/TaskCard'
import './BoardView.css'

export default function BoardView() {
  const {
    currentBoardId, columns, tasks, isLoading,
    createColumn, moveTask, searchQuery,
  } = useAppStore()

  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [isAddingCol, setIsAddingCol] = useState(false)
  const [newColName, setNewColName] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  )

  // Filter tasks based on search
  const filteredTasks = searchQuery
    ? tasks.filter(
        (t) =>
          t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.description?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : tasks

  const handleDragStart = (event: DragStartEvent) => {
    const task = tasks.find((t) => t.id === event.active.id)
    if (task) setActiveTask(task)
  }

  const handleDragOver = (_event: DragOverEvent) => {
    // Visual feedback handled by droppable state
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveTask(null)

    if (!over) return

    const taskId = active.id as number
    const overId = over.id

    // Determine target column
    const task = tasks.find((t) => t.id === taskId)
    if (!task) return

    let targetColumnId: number

    // Dropped on a column
    if (typeof overId === 'string' && overId.startsWith('col-')) {
      targetColumnId = parseInt(overId.replace('col-', ''))
    } else {
      // Dropped on another task — use that task's column
      const overTask = tasks.find((t) => t.id === overId)
      if (!overTask) return
      targetColumnId = overTask.column_id
    }

    if (task.column_id !== targetColumnId) {
      const tasksInTarget = filteredTasks.filter((t) => t.column_id === targetColumnId)
      await moveTask(taskId, targetColumnId, tasksInTarget.length)
    }
  }

  const handleAddColumn = async () => {
    if (!newColName.trim() || !currentBoardId) return
    await createColumn({ boardId: currentBoardId, name: newColName.trim() })
    setNewColName('')
    setIsAddingCol(false)
  }

  if (!currentBoardId) {
    return (
      <div className="empty-state" style={{ height: '100%' }}>
        <div className="empty-state-icon">🦣</div>
        <h2>No project selected</h2>
        <p>Create or select a project from the sidebar to get started.</p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="empty-state" style={{ height: '100%' }}>
        <Loader2 size={32} className="animate-spin" style={{ color: 'var(--accent-primary)' }} />
        <p>Loading board…</p>
      </div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="board-view">
        <div className="board-columns">
          {columns.map((column) => (
            <BoardColumn
              key={column.id}
              column={column}
              tasks={filteredTasks.filter((t) => t.column_id === column.id)}
            />
          ))}

          {/* Add Column */}
          <div className="board-add-column">
            {isAddingCol ? (
              <div className="board-new-col-form">
                <input
                  className="input"
                  placeholder="Column name..."
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddColumn()
                    if (e.key === 'Escape') setIsAddingCol(false)
                  }}
                  autoFocus
                />
                <div className="flex gap-2" style={{ marginTop: 8 }}>
                  <button className="btn btn-primary btn-sm" onClick={handleAddColumn}>
                    Add
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setIsAddingCol(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="board-add-col-btn"
                onClick={() => setIsAddingCol(true)}
              >
                <Plus size={15} />
                Add column
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Drag overlay */}
      <DragOverlay>
        {activeTask && (
          <div style={{ opacity: 0.85, transform: 'rotate(2deg)', cursor: 'grabbing' }}>
            <TaskCard task={activeTask} isDragging />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  )
}
