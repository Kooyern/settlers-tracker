import React, { useMemo, useState } from 'react'
import { Pencil, Search, Skull, Trash2, X } from 'lucide-react'
import { Screen } from '../components/ui/AppShell'
import { Sheet } from '../components/ui/Sheet'
import { Card, EmptyState, PlayerAvatar, Segmented } from '../components/ui/Primitives'
import { MatchRow } from './HomeScreen'
import { matchPoints, monthKey, seasonOf, sortByDateDesc, validAiKills } from '../lib/stats'
import { formatDay, formatDuration, formatMonth, formatSigned } from '../lib/format'

const AI_NAMES = { white: 'Hvit', black: 'Svart', yellow: 'Gul', red: 'Rød' }

export function MatchesScreen({ matches, players, seasons, scope, onScope, onViewMatch }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return sortByDateDesc(matches).filter((m) => {
      if (filter === 'draw' && m.result !== 'draw') return false
      if (filter === 'player1' && m.winnerId !== 'player1') return false
      if (filter === 'player2' && m.winnerId !== 'player2') return false
      if (term && !(m.mapName || '').toLowerCase().includes(term) && !(m.notes || '').toLowerCase().includes(term)) return false
      return true
    })
  }, [matches, search, filter])

  const grouped = useMemo(() => {
    const by = []
    for (const m of filtered) {
      const k = monthKey(m.date)
      const last = by.at(-1)
      if (last && last.key === k) last.items.push(m)
      else by.push({ key: k, items: [m] })
    }
    return by
  }, [filtered])

  const [p1, p2] = players
  const scopeOptions = [...seasons.map((s) => ({ value: s.id, label: s.name })), { value: 'all', label: 'Alt' }]

  return (
    <Screen>
      <Segmented options={scopeOptions} value={scope} onChange={onScope} />
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Søk kart eller notat…" className="input pl-10" />
        {search && <button type="button" onClick={() => setSearch('')} className="btn-icon absolute right-1 top-1/2 -translate-y-1/2" aria-label="Tøm"><X className="h-4 w-4" /></button>}
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-hide">
        {[
          { id: 'all', label: `Alle (${matches.length})` },
          { id: 'player1', label: `${p1.name} vant` },
          { id: 'player2', label: `${p2.name} vant` },
          { id: 'draw', label: 'Uavgjort' },
        ].map((f) => <button key={f.id} type="button" className="chip" data-active={filter === f.id} onClick={() => setFilter(f.id)}>{f.label}</button>)}
      </div>

      {grouped.length === 0 ? (
        <EmptyState title="Ingen kamper" description={matches.length ? 'Ingen treff for filteret.' : 'Registrer den første kampen i sesongen.'} />
      ) : grouped.map((g) => (
        <div key={g.key}>
          <div className="mb-2 flex items-baseline justify-between px-1">
            <h3 className="text-sm font-semibold text-text-secondary">{formatMonth(g.key)}</h3>
            <span className="text-[11px] text-text-muted">{g.items.length} {g.items.length === 1 ? 'kamp' : 'kamper'}</span>
          </div>
          <Card className="!p-0 divide-y divide-border">
            {g.items.map((m) => <MatchRow key={m.id} match={m} players={players} compact onClick={() => onViewMatch(m)} />)}
          </Card>
        </div>
      ))}
    </Screen>
  )
}

export function MatchDetailSheet({ match, players, seasons, onClose, onEdit, onDelete }) {
  if (!match) return null
  const winner = players.find((p) => p.id === match.winnerId)
  const draw = match.result === 'draw'
  const season = seasonOf(match, seasons)
  const handleDelete = async () => {
    if (!window.confirm('Slette denne kampen? Det kan ikke angres.')) return
    await onDelete(match.id)
    onClose()
  }
  return (
    <Sheet open={!!match} onClose={onClose} title={match.mapName || 'Kamp'} footer={
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-secondary" onClick={() => onEdit(match)}><Pencil className="h-4 w-4" />Rediger</button>
        <button type="button" className="btn btn-danger" onClick={handleDelete}><Trash2 className="h-4 w-4" />Slett</button>
      </div>
    }>
      <div className="space-y-4">
        <div className="card-soft flex items-center gap-3 p-4">
          {draw ? (
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-bg-elevated font-display text-sm font-bold text-text-secondary">U</span>
          ) : <PlayerAvatar player={winner} size={48} winner />}
          <div className="min-w-0">
            <p className="text-base font-bold">{draw ? 'Uavgjort' : `${winner?.name} vant`}</p>
            <p className="text-xs text-text-muted">{formatDay(match.date)} · {formatDuration(match.duration)}{season ? ` · ${season.name}` : ''}{match.isLiveMatch ? ' · live' : ''}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {players.map((p) => {
            const pd = match.players?.find((x) => x.playerId === p.id) || {}
            const valid = validAiKills(match, p.id)
            return (
              <div key={p.id} className="card-soft p-3">
                <div className="flex items-center gap-2"><PlayerAvatar player={p} size={24} /><span className="text-sm font-semibold">{p.name}</span></div>
                <p className="num mt-2 text-2xl font-bold" style={{ color: p.color }}>{formatSigned(matchPoints(match, p.id))}</p>
                <p className="mt-1 text-[11px] text-text-muted">
                  {Number(pd.aiEliminations || 0)} AI-drap{valid !== Number(pd.aiEliminations || 0) ? ` (${valid} tellende)` : ''}
                  {Number(pd.aiDeaths || 0) > 0 && <span className="text-danger"> · slått av AI</span>}
                </p>
              </div>
            )
          })}
        </div>

        {(match.aiColors?.length > 0 || match.aiCount > 0) && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
            <Skull className="h-4 w-4 text-text-muted" />
            {match.aiColors?.length ? match.aiColors.map((c) => <span key={c} className="badge badge-muted">{AI_NAMES[c] || c}</span>) : <span>{match.aiCount} AI</span>}
          </div>
        )}

        {match.notes && (
          <div className="card-soft p-3">
            <p className="section-label mb-1">Notat</p>
            <p className="whitespace-pre-wrap text-sm text-text-primary">{match.notes}</p>
          </div>
        )}

        {match.events?.length > 0 && (
          <div>
            <p className="section-label mb-2">Hendelser ({match.events.length})</p>
            <ul className="max-h-48 space-y-1 overflow-y-auto text-xs text-text-secondary">
              {match.events.map((e, i) => (
                <li key={i} className="flex justify-between gap-2 rounded-lg bg-bg-soft px-2 py-1">
                  <span>{eventLabel(e, players)}</span>
                  <span className="num text-text-muted">{fmtElapsed(e.elapsed)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Sheet>
  )
}

const fmtElapsed = (s) => (s == null ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`)
function eventLabel(e, players) {
  const who = players.find((p) => p.id === e.playerId)?.name || ''
  const map = { ai_eliminated: `${who} slo ut AI`, ai_attack: `${who} slått av AI`, gold_found: `${who} fant gull`, coal_found: `${who} fant kull`, iron_found: `${who} fant jern`, expansion: `${who} ekspanderte` }
  return map[e.type] || `${who} ${e.type}`
}
