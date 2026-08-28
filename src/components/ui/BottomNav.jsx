import React from 'react'
import { Home, BarChart3, Plus, ScrollText, Map } from 'lucide-react'

const LEFT = [
  { id: 'home', label: 'Hjem', icon: Home },
  { id: 'matches', label: 'Kamper', icon: ScrollText },
]
const RIGHT = [
  { id: 'stats', label: 'Statistikk', icon: BarChart3 },
  { id: 'maps', label: 'Kart', icon: Map },
]

function Tab({ tab, current, onChange }) {
  const Icon = tab.icon
  const active = current === tab.id
  return (
    <button type="button" onClick={() => onChange(tab.id)} className="bottomnav-btn" data-active={active} aria-current={active ? 'page' : undefined}>
      <Icon className="h-[22px] w-[22px]" strokeWidth={active ? 2.3 : 1.9} />
      <span>{tab.label}</span>
    </button>
  )
}

export function BottomNav({ current, onChange, hasActiveMatch }) {
  return (
    <nav className="app-bottomnav" aria-label="Hovedmeny">
      <div className="app-bottomnav-inner">
        {LEFT.map((t) => <Tab key={t.id} tab={t} current={current} onChange={onChange} />)}
        <button type="button" onClick={() => onChange(hasActiveMatch ? 'live' : 'new')} className="bottomnav-fab" aria-label="Registrer kamp">
          <Plus className="h-6 w-6" strokeWidth={2.6} />
          {hasActiveMatch && <span className="pulse-dot absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-bg-primary bg-success" />}
        </button>
        {RIGHT.map((t) => <Tab key={t.id} tab={t} current={current} onChange={onChange} />)}
      </div>
    </nav>
  )
}
