import React from 'react'
import { ChevronRight, Flame, Map as MapIcon, Plus, Play, Sparkles, Swords, Trophy } from 'lucide-react'
import { Screen } from '../components/ui/AppShell'
import { Card, FormStrip, PlayerAvatar, PlayerDot, Points, SectionLabel, Soft } from '../components/ui/Primitives'
import { SplitBar } from '../components/ui/Charts'
import { currentStreak, formStrip, matchPoints, matchesInSeason, nextMilestone, playerStats, sortByDateDesc } from '../lib/stats'
import { formatAgo, formatDay, formatDuration, formatPoints, formatSigned } from '../lib/format'

export function HomeScreen({ players, seasonMatches, allMatches, season, seasons = [], maps, activeMatch, onNewMatch, onStartLive, onResumeLive, onViewMatch, onOpenMatches, onOpenStats, onOpenMaps }) {
  const [p1, p2] = players
  const s1 = playerStats(seasonMatches, 'player1', { baseline: season?.baseline })
  const s2 = playerStats(seasonMatches, 'player2', { baseline: season?.baseline })
  const diff = s1.points - s2.points
  const leader = diff > 0 ? p1 : diff < 0 ? p2 : null
  const recent = sortByDateDesc(seasonMatches).slice(0, 5)
  const latest = sortByDateDesc(allMatches)[0]
  const milestone = nextMilestone(allMatches.length)
  const unplayed = maps.filter((m) => !allMatches.some((x) => x.mapId === m.id || x.mapName === m.name))
  const suggestion = unplayed.length ? unplayed[(allMatches.length * 7 + unplayed.length) % unplayed.length] : null
  const prevSeason = seasons.filter((s) => s.end).at(-1)
  const prevMatches = prevSeason ? matchesInSeason(allMatches, prevSeason) : []
  const prev1 = prevSeason ? playerStats(prevMatches, 'player1', { baseline: prevSeason.baseline }) : null
  const prev2 = prevSeason ? playerStats(prevMatches, 'player2', { baseline: prevSeason.baseline }) : null

  return (
    <Screen>
      {/* Standing */}
      <Card className="overflow-hidden !p-0">
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center justify-between">
            <p className="section-label">{season?.name || 'Stilling'}</p>
            <span className="text-[11px] text-text-muted">{seasonMatches.length} {seasonMatches.length === 1 ? 'kamp' : 'kamper'}</span>
          </div>
          <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <PlayerCol player={p1} stats={s1} leader={leader?.id === p1.id} form={formStrip(seasonMatches, 'player1')} streak={currentStreak(seasonMatches, 'player1')} align="left" />
            <div className="flex flex-col items-center px-1">
              <span className="font-display text-xs text-text-muted">VS</span>
              {leader
                ? <span className="badge badge-accent mt-1">{formatSigned(Math.abs(diff))}</span>
                : <span className="badge badge-draw mt-1">Likt</span>}
            </div>
            <PlayerCol player={p2} stats={s2} leader={leader?.id === p2.id} form={formStrip(seasonMatches, 'player2')} streak={currentStreak(seasonMatches, 'player2')} align="right" />
          </div>
          <div className="mt-3">
            <SplitBar a={s1.wins} b={s2.wins} draws={s1.draws} players={players} height={8} />
            <div className="mt-1 flex justify-between text-[11px] text-text-muted">
              <span>{s1.wins} seire</span><span>{s1.draws} uavgjort</span><span>{s2.wins} seire</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-border bg-bg-secondary/60 p-3">
          <button type="button" onClick={onNewMatch} className="btn btn-primary"><Plus className="h-4 w-4" />Ny kamp</button>
          <button type="button" onClick={activeMatch ? onResumeLive : onStartLive} className="btn btn-secondary">
            <Play className="h-4 w-4" />{activeMatch ? 'Fortsett live' : 'Start live'}
          </button>
        </div>
      </Card>

      {activeMatch && (
        <button type="button" onClick={onResumeLive} className="card flex w-full items-center gap-3 border-success/30 bg-success/8 px-4 py-3 text-left">
          <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-success" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-success">Kamp pågår</p>
            <p className="truncate text-xs text-text-secondary">{maps.find((m) => m.id === activeMatch.mapId)?.name || 'Ukjent kart'} · startet {formatAgo(activeMatch.startedAt)}</p>
          </div>
          <ChevronRight className="h-4 w-4 text-text-muted" />
        </button>
      )}

      {prevSeason && prevMatches.length > 0 && (
        <button type="button" onClick={onOpenStats} className="card flex w-full items-center gap-3 px-4 py-3 text-left">
          <Trophy className="h-5 w-5 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{prevSeason.name} endte <span className="num" style={{ color: p1.color }}>{formatPoints(prev1.points)}</span> – <span className="num" style={{ color: p2.color }}>{formatPoints(prev2.points)}</span></p>
            <p className="truncate text-xs text-text-muted">{prevMatches.length} kamper · {prev1.points > prev2.points ? p1.name : prev2.points > prev1.points ? p2.name : 'Ingen'} vant sesongen</p>
          </div>
          <ChevronRight className="h-4 w-4 text-text-muted" />
        </button>
      )}

      {/* Latest match */}
      {latest && (
        <div>
          <SectionLabel icon={Swords} action={<button type="button" onClick={onOpenMatches} className="text-xs font-semibold text-accent">Alle kamper</button>}>Siste kamp</SectionLabel>
          <MatchRow match={latest} players={players} onClick={() => onViewMatch(latest)} />
        </div>
      )}

      {/* Recent form list */}
      {recent.length > 1 && (
        <div>
          <SectionLabel icon={Flame}>Siste {recent.length} i sesongen</SectionLabel>
          <Card className="!p-0 divide-y divide-border">
            {recent.map((m) => <MatchRow key={m.id} match={m} players={players} compact onClick={() => onViewMatch(m)} />)}
          </Card>
        </div>
      )}

      {/* Quick insights */}
      <div className="grid grid-cols-2 gap-3">
        <button type="button" onClick={onOpenStats} className="card-soft p-3 text-left">
          <p className="section-label"><Trophy className="h-3.5 w-3.5 text-accent" />Milepæl</p>
          <p className="num mt-2 text-xl font-bold">{allMatches.length}<span className="text-sm text-text-muted"> / {milestone.next}</span></p>
          <p className="mt-0.5 text-[11px] text-text-muted">{milestone.remaining} igjen til kamp {milestone.next}</p>
        </button>
        <button type="button" onClick={onOpenMaps} className="card-soft p-3 text-left">
          <p className="section-label"><Sparkles className="h-3.5 w-3.5 text-accent" />Forslag til kart</p>
          <p className="mt-2 truncate text-sm font-semibold text-text-primary">{suggestion?.name || 'Alle kart er spilt!'}</p>
          <p className="mt-0.5 text-[11px] text-text-muted">{unplayed.length} uspilte kart igjen</p>
        </button>
      </div>
    </Screen>
  )
}

function PlayerCol({ player, stats, leader, form, streak, align }) {
  const streakText = streak.length >= 2 ? `${streak.length} ${streak.type === 'win' ? 'seire' : streak.type === 'loss' ? 'tap' : 'uavgjort'} på rad` : null
  return (
    <div className={`flex flex-col ${align === 'right' ? 'items-end text-right' : 'items-start'}`}>
      <div className={`flex items-center gap-2 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <PlayerAvatar player={player} size={36} winner={leader} />
        <span className="truncate text-sm font-semibold">{player.name}</span>
      </div>
      <p className={`font-display num mt-2 text-4xl font-bold leading-none ${leader ? 'text-accent' : 'text-text-primary'}`}>{formatPoints(stats.points)}</p>
      <p className="mt-1 text-[11px] text-text-muted">{stats.wins}–{stats.losses}–{stats.draws} · {stats.winRate}%</p>
      <div className="mt-2"><FormStrip form={form} /></div>
      {streakText && <p className={`mt-1 text-[11px] font-semibold ${streak.type === 'win' ? 'text-success' : 'text-text-muted'}`}>{streakText}</p>}
    </div>
  )
}

export function MatchRow({ match, players, onClick, compact = false }) {
  const [p1, p2] = players
  const winner = players.find((p) => p.id === match.winnerId)
  const draw = match.result === 'draw'
  const pts1 = matchPoints(match, 'player1'), pts2 = matchPoints(match, 'player2')
  return (
    <button type="button" onClick={onClick} className={`${compact ? '' : 'card'} flex w-full items-center gap-3 px-4 py-3 text-left`}>
      <div className="flex shrink-0 items-center">
        {draw ? (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-bg-elevated text-[10px] font-bold text-text-secondary">U</span>
        ) : (
          <PlayerAvatar player={winner} size={36} />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-text-primary">{draw ? 'Uavgjort' : `${winner?.name || '?'} vant`}<span className="font-normal text-text-muted"> · {match.mapName || 'Ukjent kart'}</span></p>
        <p className="mt-0.5 text-[11px] text-text-muted">{formatDay(match.date)}{match.duration > 0 ? ` · ${formatDuration(match.duration)}` : ''}{match.aiCount ? ` · ${match.aiCount} AI` : ''}</p>
      </div>
      <div className="num shrink-0 text-right text-xs">
        <span style={{ color: p1.color }}>{formatSigned(pts1)}</span>
        <span className="text-text-muted"> / </span>
        <span style={{ color: p2.color }}>{formatSigned(pts2)}</span>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-text-muted" />
    </button>
  )
}
