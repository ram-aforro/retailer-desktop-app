import { useCallback, useEffect, useState } from 'react'
import type { UpdaterStateSnapshot } from '../../shared/updater'
import { LoadingScreen } from './components/LoadingScreen'
import { UpdateNotificationModal } from './components/UpdateNotificationModal'
import { WebAppFrame, type WebAppTheme } from './components/WebAppFrame'
import { WhatsNewModal } from './components/WhatsNewModal'

const LIVE_INVENTORY_URL = 'https://aforro-retailer-web-production-5b8f.up.railway.app/inventory'
const LOADING_SCREEN_DURATION_MS = 5000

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
  const [showLoadingScreen, setShowLoadingScreen] = useState(true)
  const [webTheme, setWebTheme] = useState<WebAppTheme>('light')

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

  const handleLoadingComplete = useCallback((): void => {
    setShowLoadingScreen(false)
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

  const isDarkTheme = webTheme === 'dark'

  return (
    <div
      className={`flex h-screen w-full flex-col justify-between transition-colors duration-200 ${
        isDarkTheme ? 'bg-black text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      {/* Main Content: Live Web App Frame */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        <WebAppFrame url={LIVE_INVENTORY_URL} onThemeChange={setWebTheme} />
      </main>

      {/* Bottom Version Bar */}
      <footer
        className={`flex items-center justify-between border-t px-4 py-1.5 text-xs transition-colors duration-200 ${
          isDarkTheme
            ? 'border-neutral-800 bg-black text-slate-300'
            : 'border-slate-200 bg-white text-slate-600'
        }`}
      >
        <div className="flex items-center gap-2">
          <span>&copy; 2026 Aforro Retailer. All rights reserved.</span>
          <span className={isDarkTheme ? 'text-neutral-600' : 'text-slate-300'}>|</span>
          <span className={`font-mono ${isDarkTheme ? 'text-slate-200' : 'text-slate-800'}`}>
            v{updaterState.appVersion}
          </span>
        </div>

        {(updaterState.error && !updaterState.availableUpdate) || updaterState.availableUpdate ? (
          <div className="flex items-center gap-3">
            {updaterState.error && !updaterState.availableUpdate && (
              <span className={isDarkTheme ? 'text-rose-400' : 'text-rose-600'}>
                Update check error: {updaterState.error}
              </span>
            )}
            {updaterState.availableUpdate && (
              <button
                type="button"
                onClick={handleStartUpdate}
                disabled={isDownloadingOrDownloaded}
                className="cursor-pointer rounded-md bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {updaterState.status === 'downloaded'
                  ? 'Restarting to install...'
                  : updaterState.status === 'downloading'
                    ? `Updating (${updaterState.progress?.percent ?? 0}%)`
                    : `Update (v${updaterState.availableUpdate.version})`}
              </button>
            )}
          </div>
        ) : null}
      </footer>

      {/* Initial 5-Second Loading Screen */}
      {showLoadingScreen && (
        <LoadingScreen durationMs={LOADING_SCREEN_DURATION_MS} onComplete={handleLoadingComplete} />
      )}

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
