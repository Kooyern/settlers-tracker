import React from 'react'
import { formatPoints } from '../../lib/format'

export const Card = ({ children, className = '', ...rest }) => <div className={`card p-4 ${className}`} {...rest}>{children}</div>
export const Soft = ({ children, className = '', ...rest }) => <div className={`card-soft p-3 ${className}`} {...rest}>{children}</div>

export function SectionLabel({ icon: Icon, children, action }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <span className="section-label">{Icon && <Icon className="h-3.5 w-3.5 text-accent" />}{children}</span>
      {action}
    </div>
  )
}

export function StatTile({ label, value, sub, accent = false, className = '' }) {
  return (
    <div className={`card-soft p-3 ${className}`}>
      <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">{label}</p>
      <p className={`num mt-1 text-xl font-bold leading-none ${accent ? 'text-accent' : 'text-text-primary'}`}>{value}</p>
      {sub && <p className="mt-1 text-[11px] text-text-muted">{sub}</p>}
    </div>
  )
}

export const PlayerDot = ({ player, size = 10 }) => (
  <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: player?.color || '#888', boxShadow: `0 0 0 2px ${player?.color || '#888'}33` }} />
)

export function PlayerAvatar({ player, size = 40, winner = false }) {
  const initial = (player?.name || '?').charAt(0).toUpperCase()
  return (
    <span
      className="font-display inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white"
      style={{ width: size, height: size, fontSize: size * 0.42, background: player?.color || '#666', boxShadow: winner ? `0 0 0 3px #0b0a09, 0 0 0 5px ${player?.color}` : 'none' }}
    >{initial}</span>
  )
}

export function FormStrip({ form, size = 10 }) {
  const cls = { win: 'pip-win', loss: 'pip-loss', draw: 'pip-draw' }
  const pad = Array.from({ length: Math.max(0, 5 - form.length) })
  return (
    <span className="inline-flex items-center gap-1" title="Form, nyeste til høyre">
      {pad.map((_, i) => <span key={`e${i}`} className="pip pip-empty" style={{ width: size, height: size }} />)}
      {[...form].reverse().map((f) => <span key={f.id} className={`pip ${cls[f.outcome] || 'pip-empty'}`} style={{ width: size, height: size }} />)}
    </span>
  )
}

export function Points({ value, className = '' }) {
  return <span className={`num ${className}`}>{formatPoints(value)}</span>
}

export const Loader = ({ label = 'Laster…' }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-24 text-text-muted">
    <span className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-accent" />
    <span className="text-sm">{label}</span>
  </div>
)

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card-soft flex flex-col items-center px-5 py-10 text-center">
      {Icon && <Icon className="mb-3 h-8 w-8 text-text-muted" />}
      <p className="text-sm font-semibold text-text-primary">{title}</p>
      {description && <p className="mt-1 max-w-xs text-xs text-text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Segmented({ options, value, onChange, className = '' }) {
  return (
    <div className={`seg ${className}`}>
      {options.map((o) => (
        <button key={o.value} type="button" className="seg-btn" data-active={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  )
}

export function Stepper({ value, onChange, min = 0, max = 20, label }) {
  return (
    <div className="flex items-center gap-2">
      <button type="button" className="btn btn-ghost h-10 w-10 !min-h-0 !p-0" onClick={() => onChange(Math.max(min, value - 1))} aria-label={`Færre ${label || ''}`}>−</button>
      <span className="num w-8 text-center text-lg font-bold">{value}</span>
      <button type="button" className="btn btn-ghost h-10 w-10 !min-h-0 !p-0" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`Flere ${label || ''}`}>+</button>
    </div>
  )
}
