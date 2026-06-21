import { app, BrowserWindow, ipcMain, protocol, shell } from 'electron'
import { join } from 'path'
import { setupDatabase } from './db/schema'
import { registerTaskHandlers } from './ipc/tasks'
import { registerBoardHandlers } from './ipc/boards'
import { registerAuthHandlers } from './ipc/auth'
import { registerSyncHandlers } from './ipc/sync'

const isDev = process.env.NODE_ENV === 'development'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0d0d12',
      symbolColor: '#888',
      height: 38,
    },
    backgroundColor: '#0d0d12',
    webPreferences: {
      preload: join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    show: false,
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../dist/index.html'))
  }

  // Open external links in default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
}

// Register custom protocol for OAuth callback
app.setAsDefaultProtocolClient('mastodont')

protocol.registerSchemesAsPrivileged([
  { scheme: 'mastodont', privileges: { secure: true, standard: true } },
])

app.whenReady().then(() => {
  // Initialize DB
  setupDatabase()

  // Register IPC handlers
  registerTaskHandlers()
  registerBoardHandlers()
  registerAuthHandlers(mainWindow)
  registerSyncHandlers()

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Handle OAuth deep link callback (Windows/Linux)
app.on('second-instance', (_event, commandLine) => {
  const url = commandLine.find((arg) => arg.startsWith('mastodont://'))
  if (url) {
    mainWindow?.webContents.send('oauth-callback', url)
  }
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  }
})

// Handle OAuth deep link callback (macOS)
app.on('open-url', (_event, url) => {
  mainWindow?.webContents.send('oauth-callback', url)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// Window controls IPC
ipcMain.on('window:minimize', () => mainWindow?.minimize())
ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow?.maximize()
  }
})
ipcMain.on('window:close', () => mainWindow?.close())
