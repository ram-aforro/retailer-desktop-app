/// <reference types="vite/client" />

export interface DidFailLoadEvent extends Event {
  errorCode: number
  errorDescription: string
  validatedURL: string
  isMainFrame: boolean
}

export interface ConsoleMessageEvent extends Event {
  level: number
  message: string
  line: number
  sourceId: string
}

declare global {
  interface HTMLWebViewElement {
    src: string
    partition: string
    allowpopups: boolean
    canGoBack: () => boolean
    canGoForward: () => boolean
    goBack: () => void
    goForward: () => void
    reload: () => void
    loadURL: (url: string) => Promise<void>
    executeJavaScript: (code: string, userGesture?: boolean) => Promise<unknown>
  }
}
