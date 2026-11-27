import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { UpdaterStateSnapshot } from '../shared/updater'

const api = {
  updater: {
    getState: (): Promise<UpdaterStateSnapshot> => ipcRenderer.invoke('updater:get-state'),
    checkForUpdates: (): Promise<void> => ipcRenderer.invoke('updater:check'),
    downloadUpdate: (): Promise<void> => ipcRenderer.invoke('updater:download'),
    installUpdate: (): Promise<void> => ipcRenderer.invoke('updater:install'),
    dismissWhatsNew: (): Promise<void> => ipcRenderer.invoke('updater:dismiss-whats-new'),
    onStateChange: (callback: (state: UpdaterStateSnapshot) => void): (() => void) => {
      const listener = (_event: Electron.IpcRendererEvent, nextState: UpdaterStateSnapshot): void =>
        callback(nextState)
      ipcRenderer.on('updater:state-changed', listener)
      return () => {
        ipcRenderer.removeListener('updater:state-changed', listener)
      }
    }
  },
  getAppVersion: (): Promise<string> => ipcRenderer.invoke('app:get-version')
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
