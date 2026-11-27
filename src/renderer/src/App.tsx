import { useEffect, useState } from 'react'
import { VERSION_CHANGELOG } from '../../shared/changelog'
import type { UpdaterStateSnapshot } from '../../shared/updater'
import { UpdateNotificationModal } from './components/UpdateNotificationModal'
import { WhatsNewModal } from './components/WhatsNewModal'

const INITIAL_UPDATER_STATE: UpdaterStateSnapshot = {
  appVersion: '0.0.1',
  isPackaged: false,
  status: 'idle',
  availableUpdate: null,
  progress: null,
  whatsNew: null,
  error: null,
  lastCheckedAt: null
}

function App(): React.JSX.Element {
  const [updaterState, setUpdaterState] = useState<UpdaterStateSnapshot>(INITIAL_UPDATER_STATE)
  const [dismissedUpdateVersion, setDismissedUpdateVersion] = useState<string | null>(null)
  const [showDownloadModal, setShowDownloadModal] = useState(false)

  useEffect(() => {
    let active = true

    void window.api.updater.getState().then((snapshot) => {
      if (active) {
        setUpdaterState(snapshot)
      }
    })

    const unsubscribe = window.api.updater.onStateChange((nextState) => {
      if (active) {
        setUpdaterState(nextState)
      }
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const availableVersion = updaterState.availableUpdate?.version ?? null
  const isDownloadingOrDownloaded =
    updaterState.status === 'downloading' || updaterState.status === 'downloaded'

  const isUpdateModalOpen =
    updaterState.availableUpdate !== null &&
    (showDownloadModal || dismissedUpdateVersion !== availableVersion || isDownloadingOrDownloaded)

  const handleStartUpdate = (): void => {
    setShowDownloadModal(true)
    void window.api.updater.downloadUpdate()
  }

  const handleCancelModal = (): void => {
    if (availableVersion) {
      setDismissedUpdateVersion(availableVersion)
    }
    setShowDownloadModal(false)
  }

  const handleDismissWhatsNew = (): void => {
    void window.api.updater.dismissWhatsNew()
  }

  const currentVersionNotes =
    updaterState.whatsNew?.releaseNotes ?? VERSION_CHANGELOG[updaterState.appVersion] ?? []

  return (
    <div className="flex h-screen w-full flex-col justify-between bg-slate-950/80 text-slate-100">
      {/* Top Bar */}
      <header className="flex items-center justify-between border-b border-slate-800/80 bg-slate-900/70 px-6 py-3 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="text-sm font-semibold tracking-wide text-white">Retailer Desktop</span>
        </div>

        <div className="flex items-center gap-3">
          {updaterState.availableUpdate && (
            <button
              type="button"
              onClick={handleStartUpdate}
              disabled={isDownloadingOrDownloaded}
              className="cursor-pointer rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {updaterState.status === 'downloaded'
                ? 'Restarting to install...'
                : updaterState.status === 'downloading'
                  ? `Updating (${updaterState.progress?.percent ?? 0}%)`
                  : `Update (v${updaterState.availableUpdate.version})`}
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-8">
        <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/75 p-8 shadow-xl backdrop-blur-md">
          <h1 className="text-3xl font-bold text-white">Retailer Desktop</h1>
          <p className="mt-2 text-sm text-slate-300">Your desktop application is ready.</p>

          {currentVersionNotes.length > 0 && (
            <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                Current version changes (v{updaterState.appVersion})
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-200">
                {currentVersionNotes.map((note, index) => (
                  <li key={`${index}-${note}`} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {updaterState.error && !updaterState.availableUpdate && (
            <p className="mt-4 text-xs text-rose-300">Update check error: {updaterState.error}</p>
          )}
        </div>
      </main>

      {/* Bottom Version Bar */}
      <footer className="flex items-center justify-between border-t border-slate-800/80 bg-slate-900/70 px-6 py-2.5 text-xs text-slate-400 backdrop-blur-md">
        <span>Retailer Desktop</span>
        <span className="font-mono text-slate-300">Version {updaterState.appVersion}</span>
      </footer>

      {/* Modals */}
      <UpdateNotificationModal
        isOpen={isUpdateModalOpen}
        status={updaterState.status}
        updateInfo={updaterState.availableUpdate}
        progress={updaterState.progress}
        error={updaterState.error}
        onUpdate={handleStartUpdate}
        onCancel={handleCancelModal}
      />

      <WhatsNewModal whatsNew={updaterState.whatsNew} onDismiss={handleDismissWhatsNew} />
    </div>
  )
}

export default App
