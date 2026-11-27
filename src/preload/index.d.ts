import { ElectronAPI } from '@electron-toolkit/preload'
import type { UpdaterStateSnapshot } from '../shared/updater'

export interface RendererApi {
  updater: {
    getState: () => Promise<UpdaterStateSnapshot>
    checkForUpdates: () => Promise<void>
    downloadUpdate: () => Promise<void>
    installUpdate: () => Promise<void>
    dismissWhatsNew: () => Promise<void>
    onStateChange: (callback: (state: UpdaterStateSnapshot) => void) => () => void
  }
  getAppVersion: () => Promise<string>
}

declare global {
  interface Window {
    electron: ElectronAPI
    api: RendererApi
  }
}
