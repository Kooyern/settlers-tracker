import React from 'react'
import { ChevronLeft, Settings } from 'lucide-react'

export function TopBar({ title, subtitle, onBack, onSettings, right }) {
  return (
    <header className="app-topbar">
      <div className="app-topbar-inner">
        <div className="flex min-w-0 items-center gap-2">
          {onBack && (
            <button type="button" onClick={onBack} className="btn-icon -ml-2" aria-label="Tilbake">
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-display truncate text-[17px] font-bold tracking-wide text-text-primary">{title}</h1>
            {subtitle && <p className="truncate text-[11px] uppercase tracking-[0.18em] text-accent">{subtitle}</p>}
          </div>
        </div>
        <div className="flex items-center gap-1">
          {right}
          {onSettings && (
            <button type="button" onClick={onSettings} className="btn-icon" aria-label="Innstillinger">
              <Settings className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
