import React, { useMemo, useState } from 'react'
import { Map as MapIcon, Plus, Search, Shuffle, X } from 'lucide-react'
import { Screen } from '../components/ui/AppShell'
import { Card, EmptyState, PlayerDot, Segmented, StatTile } from '../components/ui/Primitives'
import { SplitBar } from '../components/ui/Charts'
import { mapRecords } from '../lib/stats'
import { formatDayShort, formatDuration } from '../lib/format'

export function MapsScreen({ maps, matches, players, onAddMap, onPickForNew }) {
  const [search, setSearch] = useState('')
  const [view, setView] = useState('played')
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [p1, p2] = players

  const recs = useMemo(() => mapRecords(matches, maps), [matches, maps])
  const recByMapId = useMemo(() => new Map(recs.filter((r) => r.mapId).map((r) => [r.mapId, r])), [recs])
  const recByName = useMemo(() => new Map(recs.map((r) => [r.name, r])), [recs])
  const recFor = (m) => recByMapId.get(m.id) || recByName.get(m.name)

  const term = search.trim().toLowerCase()
  const played = recs.filter((r) => !term || r.name.toLowerCase().includes(term)).sort((a, b) => b.matches - a.matches || (b.lastPlayed || '').localeCompare(a.lastPlayed || ''))
  const unplayed = maps.filter((m) => !recFor(m)).filter((m) => !term || m.name.toLowerCase().includes(term))

  const [rnd, setRnd] = useState(null)
  const shuffle = () => unplayed.length && setRnd(unplayed[Math.floor(Math.random() * unplayed.length)])

  const handleAdd = async () => {
    const name = newName.trim(); if (!name) return
    await onAddMap({ name }); setNewName(''); setAdding(false)
  }

  return (
    <Screen>
      <div className="grid grid-cols-3 gap-2">
        <StatTile label="Kart" value={maps.length} />
        <StatTile label="Spilt" value={recs.length} accent />
        <StatTile label="Uspilt" value={maps.length - recs.length} />
      </div>

      <Card className="flex items-center gap-3">
        <button type="button" onClick={shuffle} className="btn btn-secondary btn-sm shrink-0"><Shuffle className="h-4 w-4" />Trekk kart</button>
        <div className="min-w-0 flex-1">
          {rnd ? (
            <>
              <p className="truncate text-sm font-semibold">{rnd.name}</p>
              <button type="button" onClick={() => onPickForNew(rnd.id)} className="text-xs text-accent">Registrer kamp på dette kartet →</button>
            </>
          ) : <p className="text-xs text-text-muted">Tilfeldig uspilt kart til neste runde</p>}
        </div>
      </Card>

      <div className="flex items-center gap-2">
        <Segmented options={[{ value: 'played', label: `Spilt (${recs.length})` }, { value: 'unplayed', label: `Uspilt (${maps.length - recs.length})` }]} value={view} onChange={setView} />
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Søk kart…" className="input pl-10" />
        {search && <button type="button" onClick={() => setSearch('')} className="btn-icon absolute right-1 top-1/2 -translate-y-1/2" aria-label="Tøm"><X className="h-4 w-4" /></button>}
      </div>

      {view === 'played' ? (
        played.length === 0 ? <EmptyState icon={MapIcon} title="Ingen spilte kart" /> : (
          <Card className="!p-0 divide-y divide-border">
            {played.map((r) => (
              <div key={r.key} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold">{r.name}</p>
                  <p className="num shrink-0 text-xs text-text-muted">{r.matches}× · sist {formatDayShort(r.lastPlayed)}</p>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="num w-4 text-right text-xs font-bold" style={{ color: p1.color }}>{r.player1}</span>
                  <div className="flex-1"><SplitBar a={r.player1} b={r.player2} draws={r.draws} players={players} height={6} /></div>
                  <span className="num w-4 text-xs font-bold" style={{ color: p2.color }}>{r.player2}</span>
                </div>
                {r.avgDuration > 0 && <p className="mt-1 text-[11px] text-text-muted">snitt {formatDuration(r.avgDuration)}{r.draws ? ` · ${r.draws} uavgjort` : ''}</p>}
              </div>
            ))}
          </Card>
        )
      ) : (
        <Card className="!p-0 divide-y divide-border">
          {unplayed.map((m) => (
            <button key={m.id} type="button" onClick={() => onPickForNew(m.id)} className="flex w-full items-center justify-between px-4 py-2.5 text-left">
              <span className="truncate text-sm">{m.name}</span>
              <span className="text-[11px] text-accent">Spill →</span>
            </button>
          ))}
          {unplayed.length === 0 && <p className="p-5 text-center text-sm text-text-muted">Ingen treff.</p>}
        </Card>
      )}

      {adding ? (
        <div className="flex gap-2">
          <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAdd()} placeholder="Kartnavn" className="input flex-1" autoFocus />
          <button type="button" onClick={handleAdd} className="btn btn-primary">Legg til</button>
        </div>
      ) : <button type="button" onClick={() => setAdding(true)} className="btn btn-ghost btn-block"><Plus className="h-4 w-4" />Nytt kart</button>}
    </Screen>
  )
}
