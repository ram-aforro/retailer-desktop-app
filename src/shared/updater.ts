export type UpdaterStatus =
  'idle' | 'checking' | 'available' | 'downloading' | 'downloaded' | 'not-available' | 'error'

export interface UpdateAvailableInfo {
  version: string
  releaseName: string | null
  releaseNotes: string[]
  releaseDate: string
}

export interface UpdateProgressInfo {
  percent: number
  bytesPerSecond: number
  transferred: number
  total: number
}

export interface WhatsNewInfo {
  version: string
  previousVersion: string | null
  releaseName: string | null
  releaseNotes: string[]
  releaseDate: string | null
}

export interface UpdaterStateSnapshot {
  appVersion: string
  isPackaged: boolean
  status: UpdaterStatus
  availableUpdate: UpdateAvailableInfo | null
  progress: UpdateProgressInfo | null
  whatsNew: WhatsNewInfo | null
  error: string | null
  lastCheckedAt: string | null
}
