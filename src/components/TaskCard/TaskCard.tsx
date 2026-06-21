import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Calendar, Github, Flag, MessageSquare } from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import type { Task } from '../../types'
import { format, isPast, parseISO } from 'date-fns'
import './TaskCard.css'

interface Props {
  task: Task
  isDragging?: boolean
}

const PRIORITY_ICONS: Record<string, { icon: string; cls: string }> = {
  urgent: { icon: '🔴', cls: 'priority-urgent' },
  high:   { icon: '🟠', cls: 'priority-high' },
  medium: { icon: '🟡', cls: 'priority-medium' },
  low:    { icon: '⚪', cls: 'priority-low' },
}

export default function TaskCard({ task, isDragging = false }: Props) {
  const { setSelectedTask } = useAppStore()

  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging: isSortDragging,
  } = useSortable({ id: task.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortDragging ? 0.3 : 1,
  }

  const priority = PRIORITY_ICONS[task.priority] ?? PRIORITY_ICONS.medium
  const isOverdue = task.due_date && isPast(parseISO(task.due_date))

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`task-card ${isDragging ? 'task-card--dragging' : ''} animate-fadeIn`}
      onClick={() => setSelectedTask(task.id)}
      {...attributes}
      {...listeners}
    >
      {/* Priority bar */}
      <div className={`task-card-priority-bar priority-bar--${task.priority}`} />

      <div className="task-card-body">
        {/* Labels */}
        {task.labels && task.labels.length > 0 && (
          <div className="task-card-labels">
            {task.labels.slice(0, 3).map((label) => (
              <span
                key={label.id}
                className="task-label"
                style={{
                  background: `${label.color}22`,
                  color: label.color,
                  border: `1px solid ${label.color}44`,
                }}
              >
                {label.name}
              </span>
            ))}
            {task.labels.length > 3 && (
              <span className="task-label task-label--more">+{task.labels.length - 3}</span>
            )}
          </div>
        )}

        {/* Title */}
        <p className="task-card-title">{task.title}</p>

        {/* Description preview */}
        {task.description && (
          <p className="task-card-desc">{task.description}</p>
        )}

        {/* Footer */}
        <div className="task-card-footer">
          <div className="flex items-center gap-2">
            {/* Priority */}
            <span
              className={`task-card-priority ${priority.cls}`}
              data-tooltip={`Priority: ${task.priority}`}
            >
              <Flag size={11} />
            </span>

            {/* Story points */}
            {task.story_points != null && (
              <span className="task-card-points">{task.story_points}pts</span>
            )}

            {/* GitHub link */}
            {task.github_issue_number && (
              <span className="task-card-github" data-tooltip={`GitHub #${task.github_issue_number}`}>
                <Github size={11} />
                <span>#{task.github_issue_number}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Due date */}
            {task.due_date && (
              <span
                className={`task-card-due ${isOverdue ? 'task-card-due--overdue' : ''}`}
                data-tooltip={`Due: ${format(parseISO(task.due_date), 'MMM d, yyyy')}`}
              >
                <Calendar size={11} />
                <span>{format(parseISO(task.due_date), 'MMM d')}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
