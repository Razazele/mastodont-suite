import { ipcMain } from 'electron'
import { taskQueries, subtaskQueries, labelQueries, sprintQueries } from '../db/queries'

export function registerTaskHandlers() {
  // Tasks
  ipcMain.handle('tasks:getByBoard', (_e, boardId) => taskQueries.getByBoard(boardId))
  ipcMain.handle('tasks:getById', (_e, id) => taskQueries.getById(id))
  ipcMain.handle('tasks:create', (_e, data) => taskQueries.create(data))
  ipcMain.handle('tasks:update', (_e, id, data) => taskQueries.update(id, data))
  ipcMain.handle('tasks:delete', (_e, id) => taskQueries.delete(id))
  ipcMain.handle('tasks:move', (_e, taskId, columnId, position) =>
    taskQueries.move(taskId, columnId, position)
  )
  ipcMain.handle('tasks:search', (_e, query) => taskQueries.search(query))

  // Subtasks
  ipcMain.handle('subtasks:getByTask', (_e, taskId) => subtaskQueries.getByTask(taskId))
  ipcMain.handle('subtasks:create', (_e, data) => subtaskQueries.create(data))
  ipcMain.handle('subtasks:update', (_e, id, data) => subtaskQueries.update(id, data))
  ipcMain.handle('subtasks:delete', (_e, id) => subtaskQueries.delete(id))

  // Labels
  ipcMain.handle('labels:getAll', () => labelQueries.getAll())
  ipcMain.handle('labels:create', (_e, data) => labelQueries.create(data))
  ipcMain.handle('labels:delete', (_e, id) => labelQueries.delete(id))
  ipcMain.handle('labels:assignToTask', (_e, taskId, labelId) =>
    labelQueries.assignToTask(taskId, labelId)
  )
  ipcMain.handle('labels:removeFromTask', (_e, taskId, labelId) =>
    labelQueries.removeFromTask(taskId, labelId)
  )

  // Sprints
  ipcMain.handle('sprints:getByBoard', (_e, boardId) => sprintQueries.getByBoard(boardId))
  ipcMain.handle('sprints:create', (_e, data) => sprintQueries.create(data))
  ipcMain.handle('sprints:update', (_e, id, data) => sprintQueries.update(id, data))
  ipcMain.handle('sprints:delete', (_e, id) => sprintQueries.delete(id))
  ipcMain.handle('sprints:assignTask', (_e, sprintId, taskId) =>
    sprintQueries.assignTask(sprintId, taskId)
  )
  ipcMain.handle('sprints:removeTask', (_e, sprintId, taskId) =>
    sprintQueries.removeTask(sprintId, taskId)
  )
}
