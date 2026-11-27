import type { WhatsNewInfo } from '../../../shared/updater'

interface WhatsNewModalProps {
  whatsNew: WhatsNewInfo | null
  onDismiss: () => void
}

export function WhatsNewModal({
  whatsNew,
  onDismiss
}: WhatsNewModalProps): React.JSX.Element | null {
  if (!whatsNew) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-indigo-500/30 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-300 ring-1 ring-indigo-500/30">
            Updated to v{whatsNew.version}
          </span>
          {whatsNew.previousVersion && (
            <span className="text-xs text-slate-400">from v{whatsNew.previousVersion}</span>
          )}
        </div>

        <h2 id="whats-new-title" className="mt-3 text-xl font-semibold text-white">
          {whatsNew.releaseName || `What's New in v${whatsNew.version}`}
        </h2>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
            New changes in this version
          </p>
          <ul className="mt-2.5 max-h-52 space-y-2 overflow-y-auto text-sm text-slate-200">
            {whatsNew.releaseNotes.map((item, index) => (
              <li key={`${index}-${item}`} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onDismiss}
            className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}
