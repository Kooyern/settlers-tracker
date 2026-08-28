import React, { useEffect, useState } from 'react'
import { Handshake, Map as MapIcon, Play, Skull, Square, Trophy, X } from 'lucide-react'
import { Screen } from '../components/ui/AppShell'
import { Card, PlayerAvatar, SectionLabel } from '../components/ui/Primitives'
import { Sheet } from '../components/ui/Sheet'
import { MapPickerSheet } from './MapPicker'
import { AI_COLORS } from './MatchForm'

const EVENTS = [
  { id: 'gold_found', label: 'Gull' }, { id: 'coal_found', label: 'Kull' }, { id: 'iron_found', label: 'Jern' }, { id: 'expansion', label: 'Ekspandert' },
]
const fmt = (s) => `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export function LiveScreen(props) {
  return props.activeMatch ? <Active {...props} /> : <Pre {...props} />
}

function Pre({ maps, matches, onStart, onAddMap, onCancel }) {
  const [mapId, setMapId] = useState('')
  const [ai, setAi] = useState(AI_COLORS.map((a) => a.id))
  const [pick, setPick] = useState(false)
  const map = maps.find((m) => m.id === mapId)
  return (
    <Screen>
      <Card>
        <SectionLabel icon={MapIcon}>Kart</SectionLabel>
        <button type="button" onClick={() => setPick(true)} className={`input flex items-center justify-between text-left ${!mapId ? 'text-text-muted' : ''}`}>
          <span className="truncate">{map?.name || 'Velg kart…'}</span><span className="text-xs text-accent">Velg</span>
        </button>
      </Card>
      <Card>
        <SectionLabel icon={Skull}>AI-motstandere</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {AI_COLORS.map((a) => (
            <button key={a.id} type="button" className="chip" data-active={ai.includes(a.id)} onClick={() => setAi((s) => (s.includes(a.id) ? (s.length > 1 ? s.filter((x) => x !== a.id) : s) : [...s, a.id]))}>
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color }} />{a.name}
            </button>
          ))}
        </div>
      </Card>
      <p className="px-1 text-xs text-text-muted">Live-modus logger hendelser med klokkeslett underveis. AI-drap teller kun hvis motstanderen ikke er slått ut av AI først.</p>
      <div className="grid grid-cols-[1fr_2fr] gap-2">
        <button type="button" onClick={onCancel} className="btn btn-ghost">Avbryt</button>
        <button type="button" disabled={!mapId} onClick={() => onStart(mapId, ai)} className="btn btn-primary"><Play className="h-4 w-4" />Start kampen</button>
      </div>
      <MapPickerSheet open={pick} onClose={() => setPick(false)} maps={maps} matches={matches} selectedMapId={mapId} onSelect={(id) => { setMapId(id); setPick(false) }} onAddMap={onAddMap} />
    </Screen>
  )
}

function Active({ players, maps, activeMatch, onLogEvent, onEndMatch, onCancel }) {
  const [now, setNow] = useState(Date.now())
  const [ending, setEnding] = useState(false)
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  const elapsed = Math.max(0, Math.floor((now - new Date(activeMatch.startedAt).getTime()) / 1000))
  const events = activeMatch.events || []
  const map = maps.find((m) => m.id === activeMatch.mapId)
  const aiLeft = (activeMatch.aiCount || 0) - events.filter((e) => e.type === 'ai_eliminated').length
  const log = (type, playerId) => onLogEvent({ type, playerId, timestamp: Date.now(), elapsed })
  const killedByAi = (pid) => events.some((e) => e.type === 'ai_attack' && e.playerId === pid)

  return (
    <Screen>
      <Card className="text-center">
        <p className="section-label justify-center">{map?.name || 'Ukjent kart'}</p>
        <p className="font-display num mt-2 text-5xl font-bold text-accent">{fmt(elapsed)}</p>
        <p className="mt-1 text-xs text-text-muted">{aiLeft} av {activeMatch.aiCount} AI igjen</p>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        {players.map((p) => {
          const kills = events.filter((e) => e.type === 'ai_eliminated' && e.playerId === p.id).length
          const dead = killedByAi(p.id)
          return (
            <Card key={p.id} className="space-y-2">
              <div className="flex items-center gap-2"><PlayerAvatar player={p} size={28} /><span className="truncate text-sm font-semibold">{p.name}</span></div>
              <p className="num text-xs text-text-muted">{kills} AI-drap{dead ? ' · slått av AI' : ''}</p>
              <button type="button" disabled={aiLeft <= 0} onClick={() => log('ai_eliminated', p.id)} className="btn btn-primary btn-block btn-sm"><Skull className="h-4 w-4" />Slo ut AI</button>
              <button type="button" disabled={dead} onClick={() => log('ai_attack', p.id)} className="btn btn-danger btn-block btn-sm">Slått av AI</button>
              <div className="flex flex-wrap gap-1">
                {EVENTS.map((e) => <button key={e.id} type="button" className="chip !px-2 !py-1 !text-[11px]" onClick={() => log(e.id, p.id)}>{e.label}</button>)}
              </div>
            </Card>
          )
        })}
      </div>
      {events.length > 0 && (
        <Card className="!p-3">
          <p className="section-label mb-2">Logg</p>
          <ul className="max-h-40 space-y-1 overflow-y-auto text-xs">
            {[...events].reverse().map((e, i) => (
              <li key={i} className="flex justify-between rounded-lg bg-bg-soft px-2 py-1 text-text-secondary">
                <span>{players.find((p) => p.id === e.playerId)?.name} · {EVENTS.find((x) => x.id === e.type)?.label || (e.type === 'ai_eliminated' ? 'slo ut AI' : e.type === 'ai_attack' ? 'slått av AI' : e.type)}</span>
                <span className="num text-text-muted">{fmt(e.elapsed || 0)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="grid grid-cols-[1fr_2fr] gap-2">
        <button type="button" onClick={onCancel} className="btn btn-ghost"><X className="h-4 w-4" />Avbryt</button>
        <button type="button" onClick={() => setEnding(true)} className="btn btn-primary"><Square className="h-4 w-4" />Avslutt kamp</button>
      </div>
      <Sheet open={ending} onClose={() => setEnding(false)} title="Hvem vant?">
        <div className="grid grid-cols-3 gap-2">
          {players.map((p) => (
            <button key={p.id} type="button" onClick={() => onEndMatch(elapsed, p.id, 'win')} className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-bg-soft p-3">
              <PlayerAvatar player={p} size={40} /><span className="text-sm font-semibold">{p.name}</span>
            </button>
          ))}
          <button type="button" onClick={() => onEndMatch(elapsed, null, 'draw')} className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-bg-soft p-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-bg-elevated"><Handshake className="h-5 w-5" /></span><span className="text-sm font-semibold">Uavgjort</span>
          </button>
        </div>
      </Sheet>
    </Screen>
  )
}
