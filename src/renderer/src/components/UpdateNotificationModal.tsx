import type {
  UpdateAvailableInfo,
  UpdateProgressInfo,
  UpdaterStatus
} from '../../../shared/updater'

interface UpdateNotificationModalProps {
  isOpen: boolean
  status: UpdaterStatus
  updateInfo: UpdateAvailableInfo | null
  progress: UpdateProgressInfo | null
  error: string | null
  onUpdate: () => void
  onCancel: () => void
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 MB'
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function UpdateNotificationModal({
  isOpen,
  status,
  updateInfo,
  progress,
  error,
  onUpdate,
  onCancel
}: UpdateNotificationModalProps): React.JSX.Element | null {
  if (!isOpen || !updateInfo) return null

  const isDownloading = status === 'downloading'
  const isDownloaded = status === 'downloaded'
  const percent = progress?.percent ?? 0

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/30">
              v{updateInfo.version}
            </span>
            <h2 id="update-modal-title" className="mt-2 text-xl font-semibold text-white">
              New update available
            </h2>
          </div>
        </div>

        <p className="mt-2 text-sm text-slate-300">
          {isDownloaded
            ? 'Update downloaded. Restarting Retailer Desktop to install the new version...'
            : isDownloading
              ? 'Downloading the latest version from GitHub...'
              : `Retailer Desktop v${updateInfo.version} is available to install.`}
        </p>

        {updateInfo.releaseNotes.length > 0 && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
            <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
              What&apos;s in this update
            </p>
            <ul className="mt-2 max-h-40 space-y-1.5 overflow-y-auto text-sm text-slate-200">
              {updateInfo.releaseNotes.map((note, index) => (
                <li key={`${index}-${note}`} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{note}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {(isDownloading || isDownloaded) && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>{isDownloaded ? 'Installing...' : `Downloading (${percent}%)`}</span>
              {progress && progress.total > 0 && (
                <span>
                  {formatBytes(progress.transferred)} / {formatBytes(progress.total)}
                </span>
              )}
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-200"
                style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            Update failed: {error}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-3">
          {!isDownloading && !isDownloaded && (
            <button
              type="button"
              onClick={onCancel}
              className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            disabled={isDownloading || isDownloaded}
            onClick={onUpdate}
            className="cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isDownloaded
              ? 'Restarting...'
              : isDownloading
                ? `Updating (${percent}%)`
                : error
                  ? 'Retry Update'
                  : 'Update'}
          </button>
        </div>
      </div>
    </div>
  )
}
