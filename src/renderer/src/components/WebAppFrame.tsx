import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { ConsoleMessageEvent, DidFailLoadEvent } from '../env'

export type WebAppTheme = 'light' | 'dark'

export interface WebAppFrameHandle {
  goBack: () => void
  goForward: () => void
  reload: () => void
  goHome: () => void
}

export interface WebAppNavigationState {
  canGoBack: boolean
  canGoForward: boolean
  isLoading: boolean
}

interface WebAppFrameProps {
  url: string
  partition?: string
  frameRef?: React.Ref<WebAppFrameHandle>
  onNavigationStateChange?: (state: WebAppNavigationState) => void
  onThemeChange?: (theme: WebAppTheme) => void
}

const ERR_ABORTED = -3
const THEME_MESSAGE_PREFIX = '__aforro_theme__:'

const THEME_DETECTOR_SCRIPT = `
(function () {
  var PREFIX = '${THEME_MESSAGE_PREFIX}';
  function detectTheme() {
    var root = document.documentElement;
    var dataTheme = root.getAttribute('data-theme');
    if (dataTheme === 'dark' || root.classList.contains('dark')) {
      return 'dark';
    }
    if (dataTheme === 'light') {
      return 'light';
    }
    var bg = getComputedStyle(document.body || root).backgroundColor;
    var match = bg && bg.match(/\\d+/g);
    if (match && match.length >= 3) {
      var r = Number(match[0]);
      var g = Number(match[1]);
      var b = Number(match[2]);
      var alpha = match.length >= 4 ? Number(match[3]) : 1;
      if (alpha > 0) {
        var luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance < 0.5 ? 'dark' : 'light';
      }
    }
    return 'light';
  }
  var lastTheme = detectTheme();
  if (!window.__aforroThemeObserverAttached) {
    window.__aforroThemeObserverAttached = true;
    var emitIfChanged = function () {
      var nextTheme = detectTheme();
      if (nextTheme !== lastTheme) {
        lastTheme = nextTheme;
        console.debug(PREFIX + nextTheme);
      }
    };
    var observer = new MutationObserver(emitIfChanged);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'style']
    });
    window.addEventListener('storage', function (event) {
      if (event.key === 'aforro.retailer.theme') {
        emitIfChanged();
      }
    });
  }
  return lastTheme;
})();
`

export function WebAppFrame({
  url,
  partition = 'persist:aforro-retailer',
  frameRef,
  onNavigationStateChange,
  onThemeChange
}: WebAppFrameProps): React.JSX.Element {
  const webviewRef = useRef<HTMLWebViewElement | null>(null)
  const onNavChangeRef = useRef(onNavigationStateChange)
  const onThemeChangeRef = useRef(onThemeChange)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    onNavChangeRef.current = onNavigationStateChange
  }, [onNavigationStateChange])

  useEffect(() => {
    onThemeChangeRef.current = onThemeChange
  }, [onThemeChange])

  useImperativeHandle(
    frameRef,
    () => ({
      goBack: () => {
        const el = webviewRef.current
        if (el && el.canGoBack()) {
          el.goBack()
        }
      },
      goForward: () => {
        const el = webviewRef.current
        if (el && el.canGoForward()) {
          el.goForward()
        }
      },
      reload: () => {
        const el = webviewRef.current
        if (el) {
          setLoadError(null)
          el.reload()
        }
      },
      goHome: () => {
        const el = webviewRef.current
        if (el) {
          setLoadError(null)
          void el.loadURL(url)
        }
      }
    }),
    [url]
  )

  useEffect(() => {
    const el = webviewRef.current
    if (!el) return

    // Ensure Electron recognizes the boolean attribute across React custom element updates.
    el.setAttribute('allowpopups', '')

    const syncNavigationState = (loading: boolean): void => {
      const callback = onNavChangeRef.current
      if (!callback) return

      let canGoBack = false
      let canGoForward = false
      try {
        canGoBack = el.canGoBack()
        canGoForward = el.canGoForward()
      } catch {
        // Guest WebContents may not be attached yet on initial mount.
      }

      callback({
        canGoBack,
        canGoForward,
        isLoading: loading
      })
    }

    const handleStartLoading = (): void => {
      setIsLoading(true)
      setLoadError(null)
      syncNavigationState(true)
    }

    const handleStopLoading = (): void => {
      setIsLoading(false)
      syncNavigationState(false)
    }

    const syncThemeObserver = (): void => {
      void el
        .executeJavaScript(THEME_DETECTOR_SCRIPT)
        .then((detected) => {
          if (detected === 'dark' || detected === 'light') {
            onThemeChangeRef.current?.(detected)
          }
        })
        .catch(() => {
          // Ignore transient execution errors during navigation/unmount.
        })
    }

    const handleDomReady = (): void => {
      syncThemeObserver()
    }

    const handleDidFinishLoad = (): void => {
      setIsLoading(false)
      setLoadError(null)
      syncNavigationState(false)
      syncThemeObserver()
    }

    const handleConsoleMessage = (event: Event): void => {
      const consoleEvent = event as ConsoleMessageEvent
      if (!consoleEvent.message.startsWith(THEME_MESSAGE_PREFIX)) {
        return
      }
      const nextTheme = consoleEvent.message.slice(THEME_MESSAGE_PREFIX.length)
      if (nextTheme === 'dark' || nextTheme === 'light') {
        onThemeChangeRef.current?.(nextTheme)
      }
    }

    const handleDidFailLoad = (event: Event): void => {
      const failEvent = event as DidFailLoadEvent
      if (!failEvent.isMainFrame || failEvent.errorCode === ERR_ABORTED) {
        return
      }
      setIsLoading(false)
      setLoadError(failEvent.errorDescription || 'Unable to connect to the web application.')
      syncNavigationState(false)
    }

    el.addEventListener('did-start-loading', handleStartLoading)
    el.addEventListener('did-stop-loading', handleStopLoading)
    el.addEventListener('dom-ready', handleDomReady)
    el.addEventListener('did-finish-load', handleDidFinishLoad)
    el.addEventListener('console-message', handleConsoleMessage)
    el.addEventListener('did-fail-load', handleDidFailLoad)

    return () => {
      el.removeEventListener('did-start-loading', handleStartLoading)
      el.removeEventListener('did-stop-loading', handleStopLoading)
      el.removeEventListener('dom-ready', handleDomReady)
      el.removeEventListener('did-finish-load', handleDidFinishLoad)
      el.removeEventListener('console-message', handleConsoleMessage)
      el.removeEventListener('did-fail-load', handleDidFailLoad)
    }
  }, [url])

  const handleRetry = (): void => {
    const el = webviewRef.current
    if (!el) return
    setLoadError(null)
    setIsLoading(true)
    void el.loadURL(url)
  }

  return (
    <div className="relative flex h-full w-full flex-1 overflow-hidden bg-white">
      <webview
        ref={webviewRef}
        src={url}
        // eslint-disable-next-line react/no-unknown-property
        partition={partition}
        // eslint-disable-next-line react/no-unknown-property
        allowpopups={true}
        className="flex h-full w-full flex-1 border-0"
      />

      {isLoading && !loadError && (
        <div className="pointer-events-none absolute top-0 right-0 left-0 z-10 h-0.5 overflow-hidden bg-slate-200/50">
          <div className="h-full w-1/3 animate-pulse bg-emerald-500" />
        </div>
      )}

      {loadError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center text-slate-100">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-white">Unable to load Inventory</h2>
            <p className="mt-2 text-sm text-slate-300">
              Could not reach the live web application ({loadError}). Please check your internet
              connection and try again.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 cursor-pointer rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              Retry Connection
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
