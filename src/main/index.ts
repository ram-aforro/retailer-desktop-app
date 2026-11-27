import { app, shell, BrowserWindow, ipcMain, Menu, session, systemPreferences } from 'electron'
import { join } from 'path'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'
import { checkForUpdates, initUpdater } from './updater'

const WEB_APP_ORIGIN = 'https://aforro-retailer-web-production-5b8f.up.railway.app'
const WEBVIEW_PARTITION = 'persist:aforro-retailer'

const ALLOWED_WEB_PERMISSIONS = new Set([
  'clipboard-read',
  'clipboard-sanitized-write',
  'display-capture',
  'fileSystem',
  'fullscreen',
  'geolocation',
  'geolocation-approximate',
  'idle-detection',
  'local-fonts',
  'media',
  'mediaKeySystem',
  'notifications',
  'persistent-storage',
  'screen-wake-lock',
  'speaker-selection',
  'storage-access',
  'window-management'
])

function isTrustedAppOrigin(origin: string): boolean {
  try {
    return new URL(origin).origin === WEB_APP_ORIGIN
  } catch {
    return false
  }
}

function configureWebviewSession(): void {
  const webviewSession = session.fromPartition(WEBVIEW_PARTITION)

  webviewSession.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    return ALLOWED_WEB_PERMISSIONS.has(permission) && isTrustedAppOrigin(requestingOrigin)
  })

  webviewSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const origin = details.requestingUrl || webContents.getURL()
    if (!ALLOWED_WEB_PERMISSIONS.has(permission) || !isTrustedAppOrigin(origin)) {
      callback(false)
      return
    }

    if (process.platform === 'darwin' && permission === 'media') {
      const mediaTypes =
        'mediaTypes' in details && Array.isArray(details.mediaTypes) ? details.mediaTypes : []
      const checks: Promise<boolean>[] = []
      if (mediaTypes.length === 0 || mediaTypes.includes('video')) {
        checks.push(systemPreferences.askForMediaAccess('camera'))
      }
      if (mediaTypes.length === 0 || mediaTypes.includes('audio')) {
        checks.push(systemPreferences.askForMediaAccess('microphone'))
      }
      void Promise.all(checks)
        .then((results) => callback(results.every(Boolean)))
        .catch(() => callback(false))
      return
    }

    callback(true)
  })
}

function setupMacApplicationMenu(): void {
  if (process.platform !== 'darwin') {
    return
  }

  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: app.name,
      submenu: [
        { role: 'about' },
        {
          label: 'Check for Updates...',
          click: () => {
            void checkForUpdates(true)
          }
        },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    },
    { role: 'editMenu' },
    { role: 'viewMenu' },
    { role: 'windowMenu' }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

function attachWebviewHandlers(): void {
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() !== 'webview') {
      return
    }

    contents.setWindowOpenHandler((details) => {
      const targetUrl = details.url
      const isAppOrBlobPopup =
        targetUrl === 'about:blank' ||
        targetUrl.startsWith('blob:') ||
        targetUrl.startsWith('data:') ||
        targetUrl.startsWith(WEB_APP_ORIGIN) ||
        details.features.trim().length > 0

      if (isAppOrBlobPopup) {
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            autoHideMenuBar: true,
            width: 1024,
            height: 768,
            webPreferences: {
              partition: WEBVIEW_PARTITION
            }
          }
        }
      }

      if (targetUrl.startsWith('https://') || targetUrl.startsWith('http://')) {
        void shell.openExternal(targetUrl)
      }

      return { action: 'deny' }
    })
  })
}

function createWindow(): BrowserWindow {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 650,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      webviewTag: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return mainWindow
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('come.retailer.desktop')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  configureWebviewSession()
  attachWebviewHandlers()
  setupMacApplicationMenu()

  if (process.platform === 'darwin' && !app.isPackaged && app.dock) {
    app.dock.setIcon(icon)
  }

  const mainWindow = createWindow()
  initUpdater(mainWindow)

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) {
      const recreatedWindow = createWindow()
      initUpdater(recreatedWindow)
    }
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
