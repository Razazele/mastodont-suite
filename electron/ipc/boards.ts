import { ipcMain } from 'electron'
import { boardQueries, columnQueries } from '../db/queries'

export function registerBoardHandlers() {
  ipcMain.handle('boards:getAll', () => boardQueries.getAll())
  ipcMain.handle('boards:create', (_e, data) => boardQueries.create(data))
  ipcMain.handle('boards:update', (_e, id, data) => boardQueries.update(id, data))
  ipcMain.handle('boards:delete', (_e, id) => boardQueries.delete(id))

  ipcMain.handle('columns:getByBoard', (_e, boardId) => columnQueries.getByBoard(boardId))
  ipcMain.handle('columns:create', (_e, data) => columnQueries.create(data))
  ipcMain.handle('columns:update', (_e, id, data) => columnQueries.update(id, data))
  ipcMain.handle('columns:delete', (_e, id) => columnQueries.delete(id))
  ipcMain.handle('columns:reorder', (_e, boardId, columnIds) =>
    columnQueries.reorder(boardId, columnIds)
  )
}
