import React, { useState } from 'react'
import { Download, Flag, Palette } from 'lucide-react'
import { Sheet } from '../components/ui/Sheet'
import { PlayerAvatar } from '../components/ui/Primitives'
import { formatDay, formatPoints } from '../lib/format'
import { HANDICAP, pointsFor } from '../lib/stats'

const COLORS = ['#ec4899', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ef4444', '#14b8a6', '#f97316']

export function SettingsSheet({ open, onClose, players, seasons, updatePlayer, saveSeasons, onExport, matchCount }) {
  const [newSeason, setNewSeason] = useState(false)
  const active = seasons.find((s) => !s.end)

  const startNewSeason = async () => {
    const today = new Date().toISOString().slice(0, 10)
    const n = seasons.length + 1
    if (!window.confirm(`Starte Sesong ${n} fra i dag (${today})? Stillingen nullstilles til 0–0. Alle kamper beholdes i historikken.`)) return
    const list = seasons.map((s) => (s.end ? s : { ...s, end: today }))
    list.push({ id: `s${n}`, name: `Sesong ${n}`, start: today, end: null, baseline: { player1: 0, player2: 0 } })
    await saveSeasons(list)
    setNewSeason(false)
  }

  return (
    <Sheet open={open} onClose={onClose} title="Innstillinger">
      <div className="space-y-5">
        <section>
          <p className="section-label mb-2"><Palette className="h-3 w-3 text-accent" />Spillere</p>
          <div className="space-y-3">
            {players.map((p) => (
              <div key={p.id} className="card-soft p-3">
                <div className="flex items-center gap-3">
                  <PlayerAvatar player={p} size={36} />
                  <input type="text" defaultValue={p.name} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== p.name) updatePlayer(p.id, { name: v }) }} className="input flex-1" />
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLORS.map((c) => (
                    <button key={c} type="button" onClick={() => updatePlayer(p.id, { color: c })} className="h-7 w-7 rounded-full border-2" style={{ background: c, borderColor: p.color === c ? '#fff' : 'transparent' }} aria-label={c} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <p className="section-label mb-2"><Flag className="h-3 w-3 text-accent" />Sesonger</p>
          <ul className="card-soft divide-y divide-border">
            {seasons.map((s) => (
              <li key={s.id} className="flex items-center justify-between px-3 py-2 text-sm">
                <span className="font-medium">{s.name}{!s.end && <span className="badge badge-success ml-2">aktiv</span>}</span>
                <span className="text-[11px] text-text-muted">{s.start ? formatDay(s.start) : 'start'} → {s.end ? formatDay(s.end) : 'nå'}</span>
              </li>
            ))}
          </ul>
          <div className="card-soft mt-2 px-3 py-2 text-[11px] text-text-muted">
            <p className="font-medium text-text-secondary">Handicap fra {formatDay(HANDICAP.start)}</p>
            {players.map((p) => {
              const r = pointsFor(p.id, HANDICAP.start)
              return <p key={p.id}>{p.name}: seier {formatPoints(r.win)} · AI-drap {formatPoints(r.aiKill)}</p>
            })}
            <p>Begge: uavgjort 0,5 · slått av AI −1</p>
          </div>
          <button type="button" onClick={startNewSeason} className="btn btn-ghost btn-block btn-sm mt-2">Start ny sesong (nullstill til 0–0)</button>
          {active?.baseline && (active.baseline.player1 || active.baseline.player2) ? (
            <p className="mt-1 text-[11px] text-text-muted">Aktiv sesong starter med {active.baseline.player1}–{active.baseline.player2} fra notatblokk-tiden.</p>
          ) : null}
        </section>

        <section>
          <p className="section-label mb-2"><Download className="h-3 w-3 text-accent" />Data</p>
          <button type="button" onClick={onExport} className="btn btn-secondary btn-block"><Download className="h-4 w-4" />Last ned backup ({matchCount} kamper)</button>
        </section>
      </div>
    </Sheet>
  )
}
