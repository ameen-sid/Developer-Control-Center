import { BrowserWindow, screen, ipcMain } from 'electron'
import path from 'path'
import Store from 'electron-store'
import { TodoTask } from '../../renderer/types/todo'

interface StickyWindowState {
  taskId: string
  x: number
  y: number
  width: number
  height: number
  isMinimized: boolean
}

const store = new Store({ name: 'sticky-windows' })

export class StickyWindowService {
  private static windows: Map<string, BrowserWindow> = new Map()
  private static preloadPath: string

  public static init(mainWindow: BrowserWindow | null, preloadPath: string) {
    this.preloadPath = preloadPath
    // Restore windows on startup
    const savedWindows = store.get('activeWindows', []) as StickyWindowState[]
    savedWindows.forEach(state => {
      this.createStickyWindow(state.taskId, state)
    })

    // Listen for sync events
    ipcMain.on('sync-todo-update', (_event, task: TodoTask) => {
      this.broadcastToAllWindows('todo-updated', task)
    })

    ipcMain.handle('open-sticky', (_event, taskId: string) => {
      this.createStickyWindow(taskId)
    })

    ipcMain.handle('close-sticky', (_event, taskId: string) => {
      this.closeStickyWindow(taskId)
    })
  }

  public static createStickyWindow(taskId: string, initialState?: StickyWindowState) {
    if (this.windows.has(taskId)) {
      this.windows.get(taskId)?.focus()
      return
    }

    const win = new BrowserWindow({
      width: initialState?.width || 300,
      height: initialState?.height || 350,
      x: initialState?.x,
      y: initialState?.y,
      minWidth: 250,
      minHeight: 200,
      frame: false,
      transparent: true,
      alwaysOnTop: true,
      webPreferences: {
        preload: this.preloadPath,
        nodeIntegration: false,
        contextIsolation: true
      },
    })

    const isProd = process.env.NODE_ENV === 'production'
    if (isProd) {
      win.loadURL(`app://./sticky?id=${taskId}`)
    } else {
      const port = process.argv[2]
      win.loadURL(`http://localhost:${port}/sticky?id=${taskId}`)
    }

    win.on('move', () => this.saveState())
    win.on('resize', () => this.saveState())
    win.on('close', () => {
      this.windows.delete(taskId)
      this.saveState()
    })

    this.windows.set(taskId, win)
    this.saveState()
  }

  public static closeStickyWindow(taskId: string) {
    const win = this.windows.get(taskId)
    if (win) {
      win.close()
    }
  }

  private static saveState() {
    const states: StickyWindowState[] = []
    this.windows.forEach((win, taskId) => {
      const bounds = win.getBounds()
      states.push({
        taskId,
        x: bounds.x,
        y: bounds.y,
        width: bounds.width,
        height: bounds.height,
        isMinimized: win.isMinimized()
      })
    })
    store.set('activeWindows', states)
  }

  public static broadcastToAllWindows(channel: string, data: any) {
    // Send to main window if it exists
    BrowserWindow.getAllWindows().forEach(win => {
      if (!win.isDestroyed()) {
        win.webContents.send(channel, data)
      }
    })
  }

  public static getAllStickyTaskIds(): string[] {
    return Array.from(this.windows.keys())
  }
}
