import React, { useMemo, useState } from 'react'
import { Award, BarChart3, Calendar, Clock, Crown, Map as MapIcon, Skull, TrendingUp } from 'lucide-react'
import { Screen } from '../components/ui/AppShell'
import { Card, PlayerDot, SectionLabel, Segmented, StatTile } from '../components/ui/Primitives'
import { LineChart, MiniBars, SplitBar, StackedBars } from '../components/ui/Charts'
import { aiCountDistribution, mapRecords, monthlyBreakdown, playerStats, pointsTimeline, records, weekdayDistribution } from '../lib/stats'
import { WEEKDAYS, formatDay, formatDuration, formatMonth, formatPoints } from '../lib/format'

export function StatsScreen({ players, matches, allMatches, seasons, scope, onScope, season, maps, onViewMatch }) {
  const [p1, p2] = players
  const data = matches
  const baseline = scope === 'all' ? { player1: 0, player2: 0 } : season?.baseline
  const s1 = useMemo(() => playerStats(data, 'player1', { baseline }), [data, baseline])
  const s2 = useMemo(() => playerStats(data, 'player2', { baseline }), [data, baseline])
  const timeline = useMemo(() => pointsTimeline(data, baseline), [data, baseline])
  const months = useMemo(() => monthlyBreakdown(data).slice(-12).map((r) => ({ key: r.key, player1: r.player1.wins, player2: r.player2.wins, draws: r.draws })), [data])
  const rec = useMemo(() => records(data, maps), [data, maps])
  const mapsRec = useMemo(() => mapRecords(data, maps).sort((a, b) => b.matches - a.matches).slice(0, 8), [data, maps])
  const weekdays = useMemo(() => weekdayDistribution(data), [data])
  const aiDist = useMemo(() => aiCountDistribution(data), [data])
  const totalTime = s1.totalPlayTime

  const scopeOptions = [...seasons.map((s) => ({ value: s.id, label: s.name })), { value: 'all', label: 'Alt' }]

  if (!data.length) {
    return (
      <Screen>
        <Segmented options={scopeOptions} value={scope} onChange={onScope} />
        <Card className="text-center text-sm text-text-muted">
          Ingen kamper i {season?.name || 'dette utvalget'} ennå.
          {seasons.length > 1 && <button type="button" onClick={() => onScope('all')} className="mt-3 block w-full text-accent">Vis alle sesonger</button>}
        </Card>
      </Screen>
    )
  }

  return (
    <Screen>
      <div className="flex items-center justify-between gap-2">
        <Segmented options={scopeOptions} value={scope} onChange={onScope} />
        <span className="text-xs text-text-muted">{data.length} kamper</span>
      </div>

      {/* Points curve */}
      <Card>
        <SectionLabel icon={TrendingUp}>Poengutvikling</SectionLabel>
        <div className="mb-2 flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5"><PlayerDot player={p1} /> {p1.name} <b className="num">{formatPoints(s1.points)}</b></span>
          <span className="flex items-center gap-1.5"><PlayerDot player={p2} /> {p2.name} <b className="num">{formatPoints(s2.points)}</b></span>
        </div>
        <LineChart points={timeline} players={players} />
      </Card>

      {/* Head to head */}
      <Card>
        <SectionLabel icon={Crown}>Innbyrdes</SectionLabel>
        <div className="grid grid-cols-3 text-center">
          <div><p className="num text-2xl font-bold" style={{ color: p1.color }}>{s1.wins}</p><p className="text-[11px] text-text-muted">{p1.name}</p></div>
          <div><p className="num text-2xl font-bold text-text-secondary">{s1.draws}</p><p className="text-[11px] text-text-muted">Uavgjort</p></div>
          <div><p className="num text-2xl font-bold" style={{ color: p2.color }}>{s2.wins}</p><p className="text-[11px] text-text-muted">{p2.name}</p></div>
        </div>
        <div className="mt-3"><SplitBar a={s1.wins} b={s2.wins} draws={s1.draws} players={players} /></div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Compare label="Seier-%" a={`${s1.winRate}%`} b={`${s2.winRate}%`} players={players} />
          <Compare label="AI-drap" a={s1.aiKills} b={s2.aiKills} players={players} />
          <Compare label="Slått av AI" a={s1.aiDeaths} b={s2.aiDeaths} players={players} />
          <Compare label="Lengste seiersrekke" a={rec.winStreaks.player1.length} b={rec.winStreaks.player2.length} players={players} />
          <Compare label="Lengste ubeseiret" a={rec.unbeaten.player1.length} b={rec.unbeaten.player2.length} players={players} />
          <Compare label="Snitt poeng/kamp" a={formatPoints(data.length ? s1.appPoints / data.length : 0)} b={formatPoints(data.length ? s2.appPoints / data.length : 0)} players={players} />
        </div>
      </Card>

      {/* Monthly */}
      <Card>
        <SectionLabel icon={Calendar}>Seire per måned</SectionLabel>
        <StackedBars rows={months} players={players} labelOf={(r) => formatMonth(r.key).slice(0, 3)} />
        <div className="mt-2 flex gap-4 text-[11px] text-text-muted">
          <span className="flex items-center gap-1"><PlayerDot player={p1} size={8} />{p1.name}</span>
          <span className="flex items-center gap-1"><PlayerDot player={p2} size={8} />{p2.name}</span>
          <span className="flex items-center gap-1"><span className="pip pip-draw" style={{ width: 8, height: 8 }} />Uavgjort</span>
        </div>
      </Card>

      {/* Time */}
      <div className="grid grid-cols-2 gap-3">
        <StatTile label="Spilletid (kjent)" value={formatDuration(totalTime)} sub={`${s1.timedMatches} av ${data.length} med varighet`} />
        <StatTile label="Snittvarighet" value={formatDuration(s1.avgDuration)} sub="per kamp med varighet" />
        <StatTile label="Ulike kart" value={rec.uniqueMaps} sub={`av ${maps.length} i biblioteket`} />
        <StatTile label="Travleste måned" value={rec.busiestMonth ? rec.busiestMonth.matches : '–'} sub={rec.busiestMonth ? formatMonth(rec.busiestMonth.key) : ''} />
      </div>

      {/* Records */}
      <Card>
        <SectionLabel icon={Award}>Rekorder</SectionLabel>
        <ul className="divide-y divide-border text-sm">
          <Record icon={Clock} label="Lengste kamp" value={rec.longestMatch ? formatDuration(rec.longestMatch.duration) : '–'} sub={rec.longestMatch ? `${rec.longestMatch.mapName} · ${formatDay(rec.longestMatch.date)}` : ''} onClick={rec.longestMatch && (() => onViewMatch(rec.longestMatch))} />
          <Record icon={Clock} label="Korteste kamp" value={rec.shortestMatch ? formatDuration(rec.shortestMatch.duration) : '–'} sub={rec.shortestMatch ? `${rec.shortestMatch.mapName} · ${formatDay(rec.shortestMatch.date)}` : ''} onClick={rec.shortestMatch && (() => onViewMatch(rec.shortestMatch))} />
          <Record icon={Skull} label="Flest AI-drap i én kamp" value={rec.mostKillsInMatch ? `${rec.mostKillsInMatch.kills} (${players.find((p) => p.id === rec.mostKillsInMatch.playerId)?.name})` : '–'} sub={rec.mostKillsInMatch ? `${rec.mostKillsInMatch.match.mapName} · ${formatDay(rec.mostKillsInMatch.match.date)}` : ''} onClick={rec.mostKillsInMatch && (() => onViewMatch(rec.mostKillsInMatch.match))} />
          <Record icon={Crown} label="Største ledelse" value={rec.biggestLead.playerId ? `${formatPoints(rec.biggestLead.lead)} (${players.find((p) => p.id === rec.biggestLead.playerId)?.name})` : '–'} sub={rec.biggestLead.date ? formatDay(rec.biggestLead.date) : 'ved start'} />
          <Record icon={MapIcon} label="Mest spilte kart" value={rec.favouriteMap ? `${rec.favouriteMap.matches}×` : '–'} sub={rec.favouriteMap?.name || ''} />
          <Record icon={Calendar} label="Første kamp" value={rec.firstMatch ? formatDay(rec.firstMatch.date) : '–'} sub={rec.firstMatch?.mapName || ''} onClick={rec.firstMatch && (() => onViewMatch(rec.firstMatch))} />
        </ul>
      </Card>

      {/* Maps H2H */}
      {mapsRec.length > 0 && (
        <Card>
          <SectionLabel icon={MapIcon}>Kart vi spiller mest</SectionLabel>
          <ul className="space-y-3">
            {mapsRec.map((r) => (
              <li key={r.key}>
                <div className="flex items-center justify-between text-sm">
                  <span className="truncate font-medium">{r.name}</span>
                  <span className="num shrink-0 text-xs text-text-muted"><span style={{ color: p1.color }}>{r.player1}</span> – {r.draws} – <span style={{ color: p2.color }}>{r.player2}</span></span>
                </div>
                <div className="mt-1"><SplitBar a={r.player1} b={r.player2} draws={r.draws} players={players} height={6} /></div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* Weekday + AI count */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Card>
          <SectionLabel icon={BarChart3}>Når vi spiller</SectionLabel>
          <MiniBars values={weekdays} labels={WEEKDAYS} />
        </Card>
        <Card>
          <SectionLabel icon={Skull}>Antall AI-motstandere</SectionLabel>
          <ul className="space-y-2">
            {aiDist.map((r) => (
              <li key={r.aiCount} className="flex items-center gap-3 text-xs">
                <span className="w-10 shrink-0 text-text-muted">{r.aiCount} AI</span>
                <div className="flex-1"><SplitBar a={r.player1} b={r.player2} draws={r.draws} players={players} height={6} /></div>
                <span className="num w-6 shrink-0 text-right text-text-muted">{r.matches}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Screen>
  )
}

function Compare({ label, a, b, players }) {
  const [p1, p2] = players
  return (
    <div className="card-soft grid grid-cols-[auto_1fr_auto] items-center gap-2 px-3 py-2">
      <span className="num text-sm font-bold" style={{ color: p1.color }}>{a}</span>
      <span className="text-center text-[9px] leading-tight uppercase tracking-wider text-text-muted">{label}</span>
      <span className="num text-sm font-bold text-right" style={{ color: p2.color }}>{b}</span>
    </div>
  )
}

function Record({ icon: Icon, label, value, sub, onClick }) {
  const Comp = onClick ? 'button' : 'div'
  return (
    <li>
      <Comp type={onClick ? 'button' : undefined} onClick={onClick || undefined} className="flex w-full items-center gap-3 py-2.5 text-left">
        <Icon className="h-4 w-4 shrink-0 text-accent" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-text-secondary">{label}</span>
          {sub && <span className="block truncate text-[11px] text-text-muted">{sub}</span>}
        </span>
        <span className="num shrink-0 text-sm font-bold text-text-primary">{value}</span>
      </Comp>
    </li>
  )
}
