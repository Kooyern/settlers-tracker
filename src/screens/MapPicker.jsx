import React, { useMemo, useState } from 'react'
import { Check, Map as MapIcon, Plus, Search, Sparkles, Star, X } from 'lucide-react'
import { Sheet } from '../components/ui/Sheet'

export function MapPickerSheet({ open, onClose, maps, matches = [], selectedMapId, onSelect, onAddMap }) {
  const [search, setSearch] = useState('')
  const [newName, setNewName] = useState('')
  const [showAdd, setShowAdd] = useState(false)

  const plays = useMemo(() => {
    const by = {}
    for (const m of matches) {
      const key = m.mapId || `name:${m.mapName}`
      by[key] = (by[key] || 0) + 1
    }
    return (map) => (by[map.id] || 0) + (by[`name:${map.name}`] || 0)
  }, [matches])

  const recent = useMemo(() => {
    const seen = new Set(), list = []
    for (const m of matches) {
      const map = maps.find((x) => x.id === m.mapId) || maps.find((x) => x.name === m.mapName)
      if (map && !seen.has(map.id)) { seen.add(map.id); list.push(map); if (list.length >= 6) break }
    }
    return list
  }, [matches, maps])

  const unplayed = useMemo(() => maps.filter((m) => plays(m) === 0), [maps, plays])
  const suggestions = useMemo(() => {
    const seed = matches.length * 31 + unplayed.length
    return [0, 1, 2].map((i) => unplayed[(seed + i * 53) % Math.max(1, unplayed.length)]).filter(Boolean).filter((m, i, a) => a.indexOf(m) === i)
  }, [unplayed, matches.length])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return maps.filter((m) => !term || m.name.toLowerCase().includes(term)).sort((a, b) => (a.sortName || a.name).localeCompare(b.sortName || b.name))
  }, [maps, search])

  const handleAdd = async () => {
    const name = newName.trim()
    if (!name) return
    try {
      const created = await onAddMap?.({ name })
      if (created?.id) onSelect?.(created.id)
      setNewName(''); setShowAdd(false)
    } catch { alert('Kunne ikke legge til kart') }
  }

  const Row = ({ map }) => {
    const sel = selectedMapId === map.id
    const n = plays(map)
    return (
      <button type="button" onClick={() => onSelect?.(map.id)} className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2.5 text-left ${sel ? 'border-accent/40 bg-accent/10' : 'border-border bg-bg-soft'}`}>
        <MapIcon className={`h-4 w-4 shrink-0 ${sel ? 'text-accent' : 'text-text-muted'}`} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{map.name}</span>
        <span className={`num shrink-0 text-[11px] ${n ? 'text-text-muted' : 'text-accent'}`}>{n ? `${n}×` : 'ny'}</span>
        {sel && <Check className="h-4 w-4 shrink-0 text-accent" />}
      </button>
    )
  }

  return (
    <Sheet open={open} onClose={onClose} title="Velg kart">
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Søk i kart…" className="input pl-10" autoFocus />
          {search && <button type="button" onClick={() => setSearch('')} className="btn-icon absolute right-1 top-1/2 -translate-y-1/2" aria-label="Tøm"><X className="h-4 w-4" /></button>}
        </div>

        {!search && suggestions.length > 0 && (
          <div>
            <p className="section-label mb-1.5"><Sparkles className="h-3 w-3 text-accent" />Forslag (uspilt)</p>
            <div className="space-y-1">{suggestions.map((m) => <Row key={`s-${m.id}`} map={m} />)}</div>
          </div>
        )}
        {!search && recent.length > 0 && (
          <div>
            <p className="section-label mb-1.5"><Star className="h-3 w-3 text-accent" />Sist spilt</p>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide">
              {recent.map((m) => <button key={m.id} type="button" className="chip" data-active={selectedMapId === m.id} onClick={() => onSelect?.(m.id)}>{m.name}</button>)}
            </div>
          </div>
        )}

        <div>
          <p className="section-label mb-1.5">{search ? `${filtered.length} treff` : `Alle kart (${maps.length})`}</p>
          {filtered.length === 0 ? (
            <div className="card-soft p-5 text-center text-sm text-text-muted">
              Ingen kart matcher.
              {search && <button type="button" onClick={() => { setNewName(search); setShowAdd(true) }} className="mt-2 block w-full text-accent">Legg til «{search}» som nytt kart</button>}
            </div>
          ) : <div className="space-y-1">{filtered.map((m) => <Row key={m.id} map={m} />)}</div>}
        </div>

        {showAdd ? (
          <div className="flex gap-2">
            <input type="text" value={newName} onChange={(e) => setNewName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAdd()} placeholder="Kartnavn" className="input flex-1" autoFocus />
            <button type="button" onClick={handleAdd} className="btn btn-primary">Legg til</button>
          </div>
        ) : (
          <button type="button" onClick={() => setShowAdd(true)} className="btn btn-ghost btn-block btn-sm"><Plus className="h-4 w-4" />Nytt kart</button>
        )}
      </div>
    </Sheet>
  )
}
