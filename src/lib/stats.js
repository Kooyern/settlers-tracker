// Pure statistics for Settlers Tracker. No React, no Firestore.
// Data model (kept compatible with v1/v2):
//   match: { id, mapId, mapName, date (ISO), duration (min, 0 = unknown), winnerId, result 'win'|'draw',
//            players: [{ playerId, aiEliminations, aiDeaths }], events?, notes, aiColors?, aiCount? }

export const PLAYER_IDS = ['player1', 'player2']

// Points from the notepad era, before the app existed (belongs to season 1 only).
export const HISTORICAL_POINTS = { player1: 36, player2: 35 }
export const ZERO = { player1: 0, player2: 0 }

// Seasons: matches are assigned by date. `start` inclusive, `end` exclusive (ISO date or null).
export const DEFAULT_SEASONS = [
  { id: 's1', name: 'Sesong 1', start: null, end: '2026-08-27', baseline: HISTORICAL_POINTS },
  { id: 's2', name: 'Sesong 2', start: '2026-08-27', end: null, baseline: ZERO },
]

export function seasonOf(match, seasons = DEFAULT_SEASONS) {
  const d = (match?.date || '').slice(0, 10)
  return seasons.find((s) => (!s.start || d >= s.start) && (!s.end || d < s.end)) || null
}

export function matchesInSeason(matches, season) {
  if (!season) return matches
  return matches.filter((m) => {
    const d = (m.date || '').slice(0, 10)
    return (!season.start || d >= season.start) && (!season.end || d < season.end)
  })
}

export const activeSeason = (seasons = DEFAULT_SEASONS) => seasons.find((s) => !s.end) || seasons.at(-1)

export const POINTS = { win: 1, draw: 0.5, aiKill: 0.5, aiDeath: -1 }

// Handicap: Espen (player2) earns more per win and AI kill. Applies to every match from the start of season 2.
export const HANDICAP = { start: '2026-08-27', player2: { win: 1.5, aiKill: 1 } }

/** Point rates for a player on a given match date. */
export function pointsFor(playerId, date) {
  const active = (date || '').slice(0, 10) >= HANDICAP.start
  return active ? { ...POINTS, ...HANDICAP[playerId] } : POINTS
}

export const opponentOf = (playerId) => (playerId === 'player1' ? 'player2' : 'player1')

export const hasDuration = (m) => Number(m?.duration) > 0

export const sortByDateAsc = (matches) =>
  [...matches].sort((a, b) => (a.date || '').localeCompare(b.date || ''))

export const sortByDateDesc = (matches) =>
  [...matches].sort((a, b) => (b.date || '').localeCompare(a.date || ''))

/** Outcome for a player in one match: 'win' | 'loss' | 'draw' | null */
export function outcomeFor(match, playerId) {
  if (!match) return null
  if (match.result === 'draw') return 'draw'
  if (!match.winnerId) return null
  return match.winnerId === playerId ? 'win' : 'loss'
}

/** AI kills that count for points. Live matches: only kills before the opponent was taken out by AI. */
export function validAiKills(match, playerId) {
  const pdata = match.players?.find((p) => p.playerId === playerId)
  const raw = Number(pdata?.aiEliminations || 0)
  if (!match.events?.length) return raw
  const opp = opponentOf(playerId)
  const oppKilledByAi = match.events.find((e) => e.type === 'ai_attack' && e.playerId === opp)
  const kills = match.events.filter((e) => e.type === 'ai_eliminated' && e.playerId === playerId)
  if (kills.length === 0) return raw // manual override / no event detail
  return kills.filter((k) => !oppKilledByAi || k.timestamp < oppKilledByAi.timestamp).length
}

export function aiDeaths(match, playerId) {
  const pdata = match.players?.find((p) => p.playerId === playerId)
  return Number(pdata?.aiDeaths || 0)
}

export function aiKills(match, playerId) {
  const pdata = match.players?.find((p) => p.playerId === playerId)
  return Number(pdata?.aiEliminations || 0)
}

/** Points a player earned in a single match. */
export function matchPoints(match, playerId) {
  const o = outcomeFor(match, playerId)
  const rates = pointsFor(playerId, match?.date)
  let pts = 0
  if (o === 'win') pts += rates.win
  if (o === 'draw') pts += rates.draw
  pts += validAiKills(match, playerId) * rates.aiKill
  pts += aiDeaths(match, playerId) * rates.aiDeath
  return pts
}

export function playerStats(matches, playerId, { baseline = ZERO } = {}) {
  let wins = 0, losses = 0, draws = 0, kills = 0, validKills = 0, deaths = 0, playTime = 0, timed = 0, points = 0
  for (const m of matches) {
    const o = outcomeFor(m, playerId)
    if (o === 'win') wins++
    else if (o === 'loss') losses++
    else if (o === 'draw') draws++
    kills += aiKills(m, playerId)
    validKills += validAiKills(m, playerId)
    deaths += aiDeaths(m, playerId)
    if (hasDuration(m)) { playTime += Number(m.duration); timed++ }
    points += matchPoints(m, playerId)
  }
  const played = wins + losses + draws
  const historical = Number(baseline?.[playerId] || 0)
  return {
    matches: played, wins, losses, draws,
    aiKills: kills, validAiKills: validKills, aiDeaths: deaths,
    points: historical + points, appPoints: points, historicalPoints: historical,
    totalPlayTime: playTime, timedMatches: timed,
    avgDuration: timed ? Math.round(playTime / timed) : 0,
    winRate: played ? Math.round((wins / played) * 1000) / 10 : 0,
  }
}

/** Last N outcomes for a player, newest first. */
export function formStrip(matches, playerId, n = 5) {
  return sortByDateDesc(matches).slice(0, n).map((m) => ({ id: m.id, outcome: outcomeFor(m, playerId) }))
}

/** Current streak for a player: { type: 'win'|'loss'|'draw'|'unbeaten'|null, length } */
export function currentStreak(matches, playerId) {
  const desc = sortByDateDesc(matches)
  if (!desc.length) return { type: null, length: 0 }
  const first = outcomeFor(desc[0], playerId)
  let length = 0
  for (const m of desc) {
    if (outcomeFor(m, playerId) === first) length++
    else break
  }
  return { type: first, length }
}

/** Longest streak of a given outcome for a player. */
export function longestStreak(matches, playerId, type = 'win') {
  let best = 0, cur = 0, bestEnd = null
  for (const m of sortByDateAsc(matches)) {
    const o = outcomeFor(m, playerId)
    const hit = type === 'unbeaten' ? o === 'win' || o === 'draw' : o === type
    if (hit) { cur++; if (cur > best) { best = cur; bestEnd = m.date } }
    else cur = 0
  }
  return { length: best, endedAt: bestEnd }
}

/** Cumulative points over time from a baseline, oldest first. */
export function pointsTimeline(matches, baseline = ZERO) {
  const totals = { player1: Number(baseline.player1 || 0), player2: Number(baseline.player2 || 0) }
  const out = [{ index: 0, date: null, player1: totals.player1, player2: totals.player2, matchId: null }]
  sortByDateAsc(matches).forEach((m, i) => {
    for (const pid of PLAYER_IDS) totals[pid] += matchPoints(m, pid)
    out.push({ index: i + 1, date: m.date, player1: totals.player1, player2: totals.player2, matchId: m.id })
  })
  return out
}

export const monthKey = (iso) => (iso || '').slice(0, 7)
export const yearKey = (iso) => (iso || '').slice(0, 4)

/** Per-month breakdown: [{ key:'2026-08', matches, player1:{wins,points}, player2:{...}, draws }] oldest first */
export function monthlyBreakdown(matches) {
  const by = new Map()
  for (const m of sortByDateAsc(matches)) {
    const k = monthKey(m.date)
    if (!k) continue
    if (!by.has(k)) by.set(k, { key: k, matches: 0, draws: 0, player1: { wins: 0, points: 0 }, player2: { wins: 0, points: 0 } })
    const row = by.get(k)
    row.matches++
    if (m.result === 'draw') row.draws++
    for (const pid of PLAYER_IDS) {
      if (outcomeFor(m, pid) === 'win') row[pid].wins++
      row[pid].points += matchPoints(m, pid)
    }
  }
  return [...by.values()]
}

/** Standings per calendar year (app points only, no historical baseline). */
export function seasonStandings(matches) {
  const by = new Map()
  for (const m of matches) {
    const y = yearKey(m.date)
    if (!y) continue
    if (!by.has(y)) by.set(y, [])
    by.get(y).push(m)
  }
  return [...by.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([year, ms]) => ({
    year,
    matches: ms.length,
    player1: playerStats(ms, 'player1'),
    player2: playerStats(ms, 'player2'),
  }))
}

/** Head-to-head record keyed by map (mapId or fallback mapName). */
export function mapRecords(matches, maps = []) {
  const nameById = new Map(maps.map((m) => [m.id, m.name]))
  const by = new Map()
  for (const m of sortByDateDesc(matches)) {
    const key = m.mapId || m.mapName
    if (!key) continue
    if (!by.has(key)) by.set(key, { key, mapId: m.mapId || null, name: nameById.get(m.mapId) || m.mapName || 'Ukjent kart', matches: 0, draws: 0, player1: 0, player2: 0, lastPlayed: m.date, playTime: 0, timed: 0 })
    const r = by.get(key)
    r.matches++
    if (m.result === 'draw') r.draws++
    else if (m.winnerId) r[m.winnerId] = (r[m.winnerId] || 0) + 1
    if (hasDuration(m)) { r.playTime += Number(m.duration); r.timed++ }
  }
  return [...by.values()].map((r) => ({ ...r, avgDuration: r.timed ? Math.round(r.playTime / r.timed) : 0 }))
}

/** Distribution over weekdays (0 = Monday … 6 = Sunday). */
export function weekdayDistribution(matches) {
  const out = Array(7).fill(0)
  for (const m of matches) {
    if (!m.date) continue
    const d = new Date(m.date)
    if (Number.isNaN(d.getTime())) continue
    out[(d.getDay() + 6) % 7]++
  }
  return out
}

export function aiCountDistribution(matches) {
  const by = {}
  for (const m of matches) {
    const n = Number(m.aiCount ?? m.aiColors?.length ?? 0)
    if (!by[n]) by[n] = { aiCount: n, matches: 0, draws: 0, player1: 0, player2: 0 }
    by[n].matches++
    if (m.result === 'draw') by[n].draws++
    else if (m.winnerId) by[n][m.winnerId]++
  }
  return Object.values(by).sort((a, b) => a.aiCount - b.aiCount)
}

/** Assorted records for the "Rekorder" panel. */
export function records(matches, maps = []) {
  const timed = matches.filter(hasDuration)
  const longest = timed.reduce((a, m) => (!a || Number(m.duration) > Number(a.duration) ? m : a), null)
  const shortest = timed.reduce((a, m) => (!a || Number(m.duration) < Number(a.duration) ? m : a), null)
  let mostKills = null
  for (const m of matches) for (const pid of PLAYER_IDS) {
    const k = aiKills(m, pid)
    if (k > 0 && (!mostKills || k > mostKills.kills)) mostKills = { match: m, playerId: pid, kills: k }
  }
  const months = monthlyBreakdown(matches)
  const busiestMonth = months.reduce((a, r) => (!a || r.matches > a.matches ? r : a), null)
  const mapsPlayed = mapRecords(matches, maps)
  const favouriteMap = mapsPlayed.reduce((a, r) => (!a || r.matches > a.matches ? r : a), null)
  const first = sortByDateAsc(matches)[0] || null
  const bestSwing = biggestSwing(matches)
  return {
    longestMatch: longest, shortestMatch: shortest, mostKillsInMatch: mostKills,
    busiestMonth, favouriteMap, firstMatch: first, uniqueMaps: mapsPlayed.length,
    winStreaks: { player1: longestStreak(matches, 'player1', 'win'), player2: longestStreak(matches, 'player2', 'win') },
    unbeaten: { player1: longestStreak(matches, 'player1', 'unbeaten'), player2: longestStreak(matches, 'player2', 'unbeaten') },
    biggestLead: bestSwing,
  }
}

/** Largest lead either player has held over the other on the cumulative timeline. */
export function biggestSwing(matches) {
  let best = { playerId: null, lead: 0, date: null }
  for (const p of pointsTimeline(matches)) {
    const diff = p.player1 - p.player2
    if (Math.abs(diff) > best.lead) best = { playerId: diff > 0 ? 'player1' : 'player2', lead: Math.abs(diff), date: p.date }
  }
  return best
}

/** Milestones ahead (next round number etc.). */
export function nextMilestone(count) {
  const steps = [10, 25, 50, 75, 100, 150, 200, 250, 300, 400, 500, 750, 1000]
  const next = steps.find((s) => s > count) || Math.ceil((count + 1) / 100) * 100
  return { next, remaining: next - count }
}
