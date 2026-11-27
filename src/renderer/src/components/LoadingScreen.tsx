import { useEffect, useRef, useState } from 'react'

interface LoadingScreenProps {
  /** Total duration in milliseconds before automatically completing (default: 5000ms). */
  durationMs?: number
  onComplete: () => void
}

interface LoadingStage {
  id: string
  headline: string
  subtext: string
  renderIllustration: () => React.JSX.Element
}

const DEFAULT_DURATION_MS = 5000
const TICK_INTERVAL_MS = 50

function StorefrontIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 96 80" className="h-20 w-24" fill="none" aria-hidden="true">
      <rect
        x="16"
        y="34"
        width="64"
        height="36"
        rx="4"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2"
      />
      <path
        d="M12 34L18 18H78L84 34H12Z"
        fill="#ECFDF5"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M31 18L29 34M48 18V34M65 18L67 34" stroke="#0F172A" strokeWidth="1.5" />
      <rect
        x="24"
        y="45"
        width="18"
        height="25"
        rx="2"
        fill="#F8FAFC"
        stroke="#0F172A"
        strokeWidth="1.75"
      />
      <circle cx="38" cy="58" r="1.5" fill="#0F172A" />
      <rect
        x="49"
        y="45"
        width="23"
        height="15"
        rx="2"
        fill="#ECFDF5"
        stroke="#059669"
        strokeWidth="1.75"
      />
      <path d="M55 52.5H66" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
      <path d="M10 70H86" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function ShelvesIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 96 80" className="h-20 w-24" fill="none" aria-hidden="true">
      <rect
        x="18"
        y="14"
        width="60"
        height="54"
        rx="4"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2"
      />
      <path d="M18 33H78M18 51H78" stroke="#0F172A" strokeWidth="1.75" />
      <rect
        x="25"
        y="20"
        width="14"
        height="13"
        rx="2"
        fill="#ECFDF5"
        stroke="#059669"
        strokeWidth="1.75"
      />
      <rect
        x="43"
        y="22"
        width="12"
        height="11"
        rx="2"
        fill="#F1F5F9"
        stroke="#0F172A"
        strokeWidth="1.75"
      />
      <rect
        x="59"
        y="19"
        width="12"
        height="14"
        rx="2"
        fill="#F1F5F9"
        stroke="#0F172A"
        strokeWidth="1.75"
      />
      <rect
        x="24"
        y="38"
        width="18"
        height="13"
        rx="2"
        fill="#F1F5F9"
        stroke="#0F172A"
        strokeWidth="1.75"
      />
      <rect
        x="46"
        y="37"
        width="13"
        height="14"
        rx="2"
        fill="#ECFDF5"
        stroke="#059669"
        strokeWidth="1.75"
      />
      <rect
        x="63"
        y="40"
        width="9"
        height="11"
        rx="2"
        fill="#F1F5F9"
        stroke="#0F172A"
        strokeWidth="1.75"
      />
      <rect
        x="26"
        y="56"
        width="20"
        height="12"
        rx="2"
        fill="#F1F5F9"
        stroke="#0F172A"
        strokeWidth="1.75"
      />
      <rect
        x="50"
        y="56"
        width="20"
        height="12"
        rx="2"
        fill="#ECFDF5"
        stroke="#059669"
        strokeWidth="1.75"
      />
    </svg>
  )
}

function BarcodeIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 96 80" className="h-20 w-24" fill="none" aria-hidden="true">
      <rect
        x="18"
        y="18"
        width="60"
        height="44"
        rx="5"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2"
      />
      <path
        d="M28 28V52M33 28V52M39 28V52M43 28V52M49 28V52M54 28V52M58 28V52M64 28V52M68 28V52"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12 28V14H24M72 14H84V28M12 52V66H24M72 66H84V52"
        stroke="#94A3B8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="21"
        y1="40"
        x2="75"
        y2="40"
        stroke="#059669"
        strokeWidth="2"
        strokeLinecap="round"
        className="animate-store-scan-line"
      />
    </svg>
  )
}

function SettingsIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 96 80" className="h-20 w-24" fill="none" aria-hidden="true">
      <rect
        x="16"
        y="16"
        width="64"
        height="48"
        rx="5"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2"
      />
      <path d="M16 27H80" stroke="#E2E8F0" strokeWidth="1.75" />
      <circle cx="24" cy="21.5" r="1.5" fill="#94A3B8" />
      <circle cx="30" cy="21.5" r="1.5" fill="#94A3B8" />
      <circle cx="36" cy="21.5" r="1.5" fill="#94A3B8" />
      <rect x="24" y="34" width="28" height="4" rx="2" fill="#0F172A" />
      <rect x="24" y="42" width="20" height="4" rx="2" fill="#CBD5E1" />
      <rect x="24" y="50" width="24" height="4" rx="2" fill="#CBD5E1" />
      <rect
        x="57"
        y="34"
        width="15"
        height="20"
        rx="3"
        fill="#ECFDF5"
        stroke="#059669"
        strokeWidth="1.75"
      />
      <path
        d="M61.5 44L63.5 46L67.5 42"
        stroke="#059669"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function StoreReadyIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 96 80" className="h-20 w-24" fill="none" aria-hidden="true">
      <path
        d="M28 28H68L72 64C72 66.2091 70.2091 68 68 68H28C25.7909 68 24 66.2091 24 64L28 28Z"
        fill="#FFFFFF"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M38 28V22C38 16.4772 42.4772 12 48 12C53.5228 12 58 16.4772 58 22V28"
        stroke="#0F172A"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="48" cy="48" r="11" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
      <path
        d="M43.5 48L46.5 51L52.5 45"
        stroke="#059669"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const LOADING_STAGES: LoadingStage[] = [
  {
    id: 'open-store',
    headline: 'Opening your store...',
    subtext: 'Preparing your Aforro Retailer workspace',
    renderIllustration: () => <StorefrontIcon />
  },
  {
    id: 'load-inventory',
    headline: 'Loading inventory & stock...',
    subtext: 'Syncing products, categories, and quantities',
    renderIllustration: () => <ShelvesIcon />
  },
  {
    id: 'connect-scanner',
    headline: 'Preparing billing & scanner...',
    subtext: 'Checking price tags and barcode tools',
    renderIllustration: () => <BarcodeIcon />
  },
  {
    id: 'update-settings',
    headline: 'Updating store settings...',
    subtext: 'Your store will be ready in a moment',
    renderIllustration: () => <SettingsIcon />
  },
  {
    id: 'store-ready',
    headline: 'Your store is ready',
    subtext: 'Launching live inventory dashboard',
    renderIllustration: () => <StoreReadyIcon />
  }
]

export function LoadingScreen({
  durationMs = DEFAULT_DURATION_MS,
  onComplete
}: LoadingScreenProps): React.JSX.Element {
  const [elapsedMs, setElapsedMs] = useState(0)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const startTime = Date.now()

    const intervalId = window.setInterval(() => {
      const nextElapsed = Math.min(durationMs, Date.now() - startTime)
      setElapsedMs(nextElapsed)
    }, TICK_INTERVAL_MS)

    const timeoutId = window.setTimeout(() => {
      setElapsedMs(durationMs)
      onCompleteRef.current()
    }, durationMs)

    return () => {
      window.clearInterval(intervalId)
      window.clearTimeout(timeoutId)
    }
  }, [durationMs])

  const progressRatio = Math.min(1, elapsedMs / durationMs)
  const progressPercent = Math.round(progressRatio * 100)
  const secondsRemaining = Math.max(0, Math.ceil((durationMs - elapsedMs) / 1000))
  const stageIndex = Math.min(
    LOADING_STAGES.length - 1,
    Math.floor(progressRatio * LOADING_STAGES.length)
  )

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-50 px-6 text-slate-900 select-none"
      role="status"
      aria-live="polite"
      aria-label="Opening Aforro Retailer"
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white px-8 py-7 shadow-sm">
        {/* Clean Brand Wordmark */}
        <div className="flex items-center justify-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          <span className="text-xs font-semibold tracking-widest text-slate-500 uppercase">
            Aforro Retailer
          </span>
        </div>

        {/* Fixed-Height Cross-Fading Store Illustration (No Layout Shift) */}
        <div className="relative mt-5 h-24 w-full overflow-hidden rounded-xl border border-slate-100 bg-slate-50/70">
          {LOADING_STAGES.map((stage, idx) => (
            <div
              key={stage.id}
              className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 ease-out ${
                idx === stageIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              {stage.renderIllustration()}
            </div>
          ))}
        </div>

        {/* Fixed-Height Cross-Fading Status Copy (No Layout Shift) */}
        <div className="relative mt-5 h-12 w-full overflow-hidden text-center">
          {LOADING_STAGES.map((stage, idx) => (
            <div
              key={stage.id}
              className={`absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-300 ease-out ${
                idx === stageIndex ? 'opacity-100' : 'pointer-events-none opacity-0'
              }`}
            >
              <h1 className="truncate text-base font-semibold tracking-tight text-slate-900">
                {stage.headline}
              </h1>
              <p className="mt-0.5 truncate text-xs text-slate-500">{stage.subtext}</p>
            </div>
          ))}
        </div>

        {/* Clean Progress Track */}
        <div className="mt-6">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-600 transition-[width] duration-75 ease-linear"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>{progressPercent}%</span>
            <span>{secondsRemaining > 0 ? `Ready in ${secondsRemaining}s` : 'Opening...'}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
