import React, { useMemo, useState } from 'react'
import { Calendar, Check, Clock, Handshake, Map as MapIcon, Skull, Trophy } from 'lucide-react'
import { Screen } from '../components/ui/AppShell'
import { Card, PlayerAvatar, SectionLabel, Stepper } from '../components/ui/Primitives'
import { MapPickerSheet } from './MapPicker'
import { fromLocalInput, toLocalInput } from '../lib/format'

export const AI_COLORS = [
  { id: 'white', name: 'Hvit', color: '#e5e5e5' },
  { id: 'black', name: 'Svart', color: '#525252' },
  { id: 'yellow', name: 'Gul', color: '#eab308' },
  { id: 'red', name: 'Rød', color: '#ef4444' },
]

/** Single-screen form used both for new matches and editing. */
export function MatchForm({ players, maps, matches, initial, onSubmit, onCancel, onAddMap }) {
  const editing = !!initial?.id
  const [form, setForm] = useState(() => ({
    mapId: initial?.mapId || '',
    dateLocal: toLocalInput(initial?.date),
    duration: initial?.duration ? String(initial.duration) : '',
    result: initial?.result || 'win',
    winnerId: initial?.winnerId || '',
    notes: initial?.notes || '',
    aiColors: initial?.aiColors || AI_COLORS.map((a) => a.id),
    players: players.map((p) => {
      const pd = initial?.players?.find((x) => x.playerId === p.id)
      return { playerId: p.id, aiEliminations: Number(pd?.aiEliminations || 0), aiDeaths: Number(pd?.aiDeaths || 0) }
    }),
  }))
  const [showPicker, setShowPicker] = useState(false)
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const setP = (pid, k, v) => setForm((f) => ({ ...f, players: f.players.map((p) => (p.playerId === pid ? { ...p, [k]: v } : p)) }))
  const selectedMap = useMemo(() => maps.find((m) => m.id === form.mapId), [maps, form.mapId])

  const valid = form.mapId && (form.result === 'draw' || form.winnerId)
  const submit = async () => {
    if (!valid || saving) return
    setSaving(true)
    try {
      await onSubmit({
        mapId: form.mapId,
        mapName: selectedMap?.name || initial?.mapName || '',
        date: fromLocalInput(form.dateLocal),
        duration: Number(form.duration) || 0,
        result: form.result,
        winnerId: form.result === 'draw' ? null : form.winnerId,
        players: form.players,
        aiColors: form.aiColors,
        aiCount: form.aiColors.length,
        notes: form.notes.trim(),
      })
    } finally { setSaving(false) }
  }

  return (
    <Screen>
      <Card>
        <SectionLabel icon={MapIcon}>Kart</SectionLabel>
        <button type="button" onClick={() => setShowPicker(true)} className={`input flex items-center justify-between text-left ${!form.mapId ? 'text-text-muted' : ''}`}>
          <span className="truncate">{selectedMap?.name || initial?.mapName || 'Velg kart…'}</span>
          <span className="text-xs text-accent">{form.mapId ? 'Bytt' : 'Velg'}</span>
        </button>
      </Card>

      <Card>
        <SectionLabel icon={Trophy}>Resultat</SectionLabel>
        <div className="grid grid-cols-3 gap-2">
          {players.map((p) => {
            const on = form.result === 'win' && form.winnerId === p.id
            return (
              <button key={p.id} type="button" onClick={() => { set('result', 'win'); set('winnerId', p.id) }} className={`flex flex-col items-center gap-2 rounded-2xl border p-3 ${on ? 'border-accent/50 bg-accent/10' : 'border-border bg-bg-soft'}`}>
                <PlayerAvatar player={p} size={40} winner={on} />
                <span className="text-sm font-semibold">{p.name}</span>
                <span className="text-[11px] text-text-muted">vant</span>
              </button>
            )
          })}
          <button type="button" onClick={() => { set('result', 'draw'); set('winnerId', '') }} className={`flex flex-col items-center gap-2 rounded-2xl border p-3 ${form.result === 'draw' ? 'border-accent/50 bg-accent/10' : 'border-border bg-bg-soft'}`}>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-bg-elevated"><Handshake className="h-5 w-5 text-text-secondary" /></span>
            <span className="text-sm font-semibold">Uavgjort</span>
            <span className="text-[11px] text-text-muted">0,5 hver</span>
          </button>
        </div>
      </Card>

      <Card>
        <SectionLabel icon={Skull}>AI-motstandere</SectionLabel>
        <div className="flex flex-wrap gap-2">
          {AI_COLORS.map((a) => {
            const on = form.aiColors.includes(a.id)
            return (
              <button key={a.id} type="button" className="chip" data-active={on} onClick={() => set('aiColors', on ? form.aiColors.filter((x) => x !== a.id) : [...form.aiColors, a.id])}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color }} />{a.name}
              </button>
            )
          })}
        </div>
        <div className="mt-4 space-y-3">
          {players.map((p) => {
            const pd = form.players.find((x) => x.playerId === p.id)
            return (
              <div key={p.id} className="card-soft flex items-center justify-between gap-3 p-3">
                <div className="flex min-w-0 items-center gap-2"><PlayerAvatar player={p} size={28} /><span className="truncate text-sm font-semibold">{p.name}</span></div>
                <div className="flex items-center gap-4">
                  <div className="text-center">
                    <p className="mb-1 text-[10px] uppercase tracking-wider text-text-muted">AI-drap</p>
                    <Stepper value={pd.aiEliminations} onChange={(v) => setP(p.id, 'aiEliminations', v)} max={form.aiColors.length || 6} label="AI-drap" />
                  </div>
                  <button type="button" onClick={() => setP(p.id, 'aiDeaths', pd.aiDeaths ? 0 : 1)} className={`chip ${pd.aiDeaths ? '!border-danger/40 !bg-danger/10 !text-danger' : ''}`} data-active={false}>
                    <Skull className="h-3.5 w-3.5" />{pd.aiDeaths ? 'Slått av AI' : 'Overlevde'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      <Card>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label"><Calendar className="mr-1 inline h-3 w-3" />Dato</label>
            <input type="datetime-local" value={form.dateLocal} onChange={(e) => set('dateLocal', e.target.value)} className="input" />
          </div>
          <div>
            <label className="label"><Clock className="mr-1 inline h-3 w-3" />Varighet (min)</label>
            <input type="number" inputMode="numeric" min="0" value={form.duration} onChange={(e) => set('duration', e.target.value)} placeholder="ukjent" className="input" />
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {[60, 90, 120, 150, 180].map((m) => <button key={m} type="button" className="chip" data-active={String(m) === form.duration} onClick={() => set('duration', String(m))}>{m} min</button>)}
        </div>
        <div className="mt-3">
          <label className="label">Notat</label>
          <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Hva skjedde? Dårlig plass, kynisk trekk, gullfunn…" className="input" />
        </div>
      </Card>

      <div className="grid grid-cols-[1fr_2fr] gap-2">
        <button type="button" onClick={onCancel} className="btn btn-ghost">Avbryt</button>
        <button type="button" onClick={submit} disabled={!valid || saving} className="btn btn-primary"><Check className="h-4 w-4" />{editing ? 'Lagre endringer' : 'Lagre kamp'}</button>
      </div>

      <MapPickerSheet open={showPicker} onClose={() => setShowPicker(false)} maps={maps} matches={matches} selectedMapId={form.mapId} onSelect={(id) => { set('mapId', id); setShowPicker(false) }} onAddMap={onAddMap} />
    </Screen>
  )
}
