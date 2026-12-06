import type { ReactNode } from 'react'
import { navigate, type Route } from '../lib/router'

export function Logo() {
  return (
    <button onClick={() => navigate('/')} className="flex items-center gap-2 text-lg font-bold" aria-label="الرئيسية">
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-ember text-white">
        <svg viewBox="0 0 24 24" className="h-4 w-4 -scale-x-100" fill="currentColor" aria-hidden><path d="M7 4l13 8-13 8z" /></svg>
      </span>
      ابدأ بهذا
    </button>
  )
}

export function Layout({ route, children }: { route: Route; children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 pb-10 sm:px-6">
      <header className="no-print flex items-center justify-between py-4">
        <Logo />
        <nav className="flex items-center gap-1 text-sm">
          {route !== '/settings' && (
            <button onClick={() => navigate('/settings')} className="btn-ghost min-h-10 px-3 text-sm" aria-label="الإعدادات">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>
              الإعدادات
            </button>
          )}
        </nav>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  )
}
