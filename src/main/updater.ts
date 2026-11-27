import { app, BrowserWindow, ipcMain, Notification } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import { autoUpdater, type UpdateInfo } from 'electron-updater'
import { VERSION_CHANGELOG } from '../shared/changelog'
import type { UpdateAvailableInfo, UpdaterStateSnapshot, WhatsNewInfo } from '../shared/updater'

const CHECK_INTERVAL_MS = 2 * 60 * 1000
const FOCUS_CHECK_THROTTLE_MS = 30 * 1000
const UPDATER_STATE_CHANNEL = 'updater:state-changed'

interface VersionStateFile {
  lastSeenVersion?: string
}

interface PendingUpdateFile {
  version: string
  releaseName: string | null
  releaseNotes: string[]
  releaseDate: string | null
}

let activeWindow: BrowserWindow | null = null
let initialized = false
let pollTimer: ReturnType<typeof setInterval> | null = null
let lastCheckStartedAt = 0
let lastCheckWasManual = false

const state: UpdaterStateSnapshot = {
  appVersion: app.getVersion(),
  isPackaged: app.isPackaged,
  status: 'idle',
  availableUpdate: null,
  progress: null,
  whatsNew: null,
  error: null,
  lastCheckedAt: null
}

function getVersionStatePath(): string {
  return path.join(app.getPath('userData'), 'version-state.json')
}

function getPendingUpdatePath(): string {
  return path.join(app.getPath('userData'), 'pending-update.json')
}

function readJsonFile<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T
  } catch (error) {
    console.warn(`[updater] Failed to read ${filePath}:`, error)
    return null
  }
}

function writeJsonFile(filePath: string, data: unknown): void {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8')
  } catch (error) {
    console.warn(`[updater] Failed to write ${filePath}:`, error)
  }
}

function removeFile(filePath: string): void {
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath)
    }
  } catch (error) {
    console.warn(`[updater] Failed to delete ${filePath}:`, error)
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
}

function stripHtmlToLines(html: string): string[] {
  const normalized = html
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|li|h[1-6]|tr)\s*>/gi, '\n')
    .replace(/<\s*li[^>]*>/gi, '')
    .replace(/<[^>]+>/g, '')

  return decodeHtmlEntities(normalized)
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•]\s*/, '').trim())
    .filter((line) => line.length > 0)
}

function parseReleaseNotes(rawNotes: UpdateInfo['releaseNotes']): string[] {
  if (!rawNotes) return []

  if (typeof rawNotes === 'string') {
    return stripHtmlToLines(rawNotes)
  }

  if (Array.isArray(rawNotes)) {
    const lines: string[] = []
    for (const entry of rawNotes) {
      if (entry.note) {
        lines.push(...stripHtmlToLines(entry.note))
      }
    }
    return lines
  }

  return []
}

function mergeUniqueNotes(primary: string[], secondary: string[]): string[] {
  const seen = new Set<string>()
  const merged: string[] = []

  for (const item of [...primary, ...secondary]) {
    const trimmed = item.trim()
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed)
      merged.push(trimmed)
    }
  }

  return merged
}

function getSnapshot(): UpdaterStateSnapshot {
  return {
    ...state,
    availableUpdate: state.availableUpdate ? { ...state.availableUpdate } : null,
    progress: state.progress ? { ...state.progress } : null,
    whatsNew: state.whatsNew ? { ...state.whatsNew } : null
  }
}

function broadcastState(): void {
  if (activeWindow && !activeWindow.isDestroyed()) {
    activeWindow.webContents.send(UPDATER_STATE_CHANNEL, getSnapshot())
  }
}

function loadPostUpdateWhatsNew(): void {
  const currentVersion = app.getVersion()
  const versionState = readJsonFile<VersionStateFile>(getVersionStatePath())
  const pendingUpdate = readJsonFile<PendingUpdateFile>(getPendingUpdatePath())
  const localNotes = VERSION_CHANGELOG[currentVersion] ?? []

  if (!versionState?.lastSeenVersion) {
    writeJsonFile(getVersionStatePath(), { lastSeenVersion: currentVersion })
    return
  }

  if (versionState.lastSeenVersion !== currentVersion) {
    const remoteNotes =
      pendingUpdate && pendingUpdate.version === currentVersion ? pendingUpdate.releaseNotes : []
    const combinedNotes = mergeUniqueNotes(remoteNotes, localNotes)

    const whatsNew: WhatsNewInfo = {
      version: currentVersion,
      previousVersion: versionState.lastSeenVersion,
      releaseName:
        pendingUpdate && pendingUpdate.version === currentVersion
          ? pendingUpdate.releaseName
          : null,
      releaseNotes:
        combinedNotes.length > 0
          ? combinedNotes
          : [`Updated from v${versionState.lastSeenVersion} to v${currentVersion}.`],
      releaseDate:
        pendingUpdate && pendingUpdate.version === currentVersion ? pendingUpdate.releaseDate : null
    }

    state.whatsNew = whatsNew
    return
  }

  if (pendingUpdate && pendingUpdate.version === currentVersion) {
    removeFile(getPendingUpdatePath())
  }
}

function savePendingUpdate(info: UpdateAvailableInfo): void {
  const payload: PendingUpdateFile = {
    version: info.version,
    releaseName: info.releaseName,
    releaseNotes: info.releaseNotes,
    releaseDate: info.releaseDate
  }
  writeJsonFile(getPendingUpdatePath(), payload)
}

function canCheckForUpdates(): boolean {
  return app.isPackaged || process.env.FORCE_DEV_UPDATER === 'true'
}

export async function checkForUpdates(isManual = false): Promise<void> {
  if (!canCheckForUpdates()) {
    if (isManual) {
      state.lastCheckedAt = new Date().toISOString()
      state.status = 'not-available'
      state.error = null
      broadcastState()
    }
    return
  }

  if (
    state.status === 'checking' ||
    state.status === 'downloading' ||
    state.status === 'downloaded'
  ) {
    return
  }

  lastCheckStartedAt = Date.now()
  lastCheckWasManual = isManual
  state.status = 'checking'
  state.error = null
  broadcastState()

  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.warn('[updater] Update check failed:', message)
    if (isManual) {
      state.status = state.availableUpdate ? 'available' : 'error'
      state.error = message
    } else {
      state.status = state.availableUpdate ? 'available' : 'idle'
    }
    broadcastState()
  }
}

function setupAutoUpdaterEvents(): void {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowDowngrade = false

  if (process.env.FORCE_DEV_UPDATER === 'true') {
    autoUpdater.forceDevUpdateConfig = true
  }

  autoUpdater.on('checking-for-update', () => {
    state.status = 'checking'
    state.error = null
    broadcastState()
  })

  autoUpdater.on('update-available', (info: UpdateInfo) => {
    const localNotes = VERSION_CHANGELOG[info.version] ?? []
    const parsedNotes = mergeUniqueNotes(parseReleaseNotes(info.releaseNotes), localNotes)

    const available: UpdateAvailableInfo = {
      version: info.version,
      releaseName: info.releaseName ?? null,
      releaseNotes: parsedNotes,
      releaseDate: info.releaseDate
    }

    state.availableUpdate = available
    state.status = 'available'
    state.error = null
    state.lastCheckedAt = new Date().toISOString()
    savePendingUpdate(available)
    broadcastState()

    if (activeWindow && !activeWindow.isDestroyed() && !activeWindow.isFocused()) {
      if (Notification.isSupported()) {
        const notification = new Notification({
          title: 'New update available',
          body: `Retailer Desktop v${info.version} is ready to install.`
        })
        notification.on('click', () => {
          if (activeWindow && !activeWindow.isDestroyed()) {
            if (activeWindow.isMinimized()) activeWindow.restore()
            activeWindow.focus()
          }
        })
        notification.show()
      }
    }
  })

  autoUpdater.on('update-not-available', () => {
    state.availableUpdate = null
    state.progress = null
    state.status = 'not-available'
    state.error = null
    state.lastCheckedAt = new Date().toISOString()
    broadcastState()
  })

  autoUpdater.on('download-progress', (progress) => {
    state.status = 'downloading'
    state.progress = {
      percent: Math.round(progress.percent),
      bytesPerSecond: progress.bytesPerSecond,
      transferred: progress.transferred,
      total: progress.total
    }
    broadcastState()
  })

  autoUpdater.on('update-downloaded', (event) => {
    const localNotes = VERSION_CHANGELOG[event.version] ?? []
    const parsedNotes = mergeUniqueNotes(parseReleaseNotes(event.releaseNotes), localNotes)

    savePendingUpdate({
      version: event.version,
      releaseName: event.releaseName ?? state.availableUpdate?.releaseName ?? null,
      releaseNotes:
        parsedNotes.length > 0 ? parsedNotes : (state.availableUpdate?.releaseNotes ?? []),
      releaseDate: event.releaseDate ?? state.availableUpdate?.releaseDate ?? ''
    })

    state.status = 'downloaded'
    state.progress = {
      percent: 100,
      bytesPerSecond: 0,
      transferred: state.progress?.total ?? 1,
      total: state.progress?.total ?? 1
    }
    state.error = null
    broadcastState()

    setTimeout(() => {
      autoUpdater.quitAndInstall(true, true)
    }, 600)
  })

  autoUpdater.on('error', (error) => {
    const message = error instanceof Error ? error.message : String(error)
    console.warn('[updater] AutoUpdater error:', message)

    if (state.status === 'downloading' || lastCheckWasManual) {
      state.status = state.availableUpdate ? 'available' : 'error'
      state.progress = null
      state.error = message
    } else {
      state.status = state.availableUpdate ? 'available' : 'idle'
    }
    broadcastState()
  })
}

function registerIpcHandlers(): void {
  ipcMain.handle('updater:get-state', () => getSnapshot())

  ipcMain.handle('updater:check', async () => {
    await checkForUpdates(true)
  })

  ipcMain.handle('updater:download', async () => {
    if (!state.availableUpdate) return
    if (state.status === 'downloading' || state.status === 'downloaded') return

    state.status = 'downloading'
    state.progress = { percent: 0, bytesPerSecond: 0, transferred: 0, total: 0 }
    state.error = null
    broadcastState()

    try {
      await autoUpdater.downloadUpdate()
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      state.status = 'available'
      state.progress = null
      state.error = message
      broadcastState()
    }
  })

  ipcMain.handle('updater:install', () => {
    if (state.status === 'downloaded') {
      autoUpdater.quitAndInstall(true, true)
    }
  })

  ipcMain.handle('updater:dismiss-whats-new', () => {
    writeJsonFile(getVersionStatePath(), { lastSeenVersion: app.getVersion() })
    removeFile(getPendingUpdatePath())
    state.whatsNew = null
    broadcastState()
  })

  ipcMain.handle('app:get-version', () => app.getVersion())
}

export function initUpdater(mainWindow: BrowserWindow): void {
  activeWindow = mainWindow

  mainWindow.on('focus', () => {
    if (Date.now() - lastCheckStartedAt >= FOCUS_CHECK_THROTTLE_MS) {
      void checkForUpdates(false)
    }
  })

  if (!initialized) {
    initialized = true
    loadPostUpdateWhatsNew()
    setupAutoUpdaterEvents()
    registerIpcHandlers()

    pollTimer = setInterval(() => {
      void checkForUpdates(false)
    }, CHECK_INTERVAL_MS)

    app.on('before-quit', () => {
      if (pollTimer) {
        clearInterval(pollTimer)
        pollTimer = null
      }
    })
  }

  mainWindow.once('ready-to-show', () => {
    broadcastState()
    void checkForUpdates(false)
  })
}
