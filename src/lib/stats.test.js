import { describe, it, expect } from 'vitest'
import {
  matchPoints, playerStats, pointsTimeline, currentStreak, longestStreak,
  validAiKills, monthlyBreakdown, seasonStandings, HISTORICAL_POINTS, nextMilestone, seasonOf, matchesInSeason, DEFAULT_SEASONS, activeSeason, pointsFor,
} from './stats'

const win = (winnerId, date, extra = {}) => ({
  id: date, date, result: 'win', winnerId, duration: 60,
  players: [{ playerId: 'player1', aiEliminations: 0, aiDeaths: 0 }, { playerId: 'player2', aiEliminations: 0, aiDeaths: 0 }],
  ...extra,
})
const draw = (date) => ({ ...win(null, date), result: 'draw', winnerId: null })

describe('matchPoints', () => {
  it('gives 1 for win, 0 for loss', () => {
    const m = win('player1', '2026-01-01')
    expect(matchPoints(m, 'player1')).toBe(1)
    expect(matchPoints(m, 'player2')).toBe(0)
  })
  it('gives 0.5 each for draw', () => {
    expect(matchPoints(draw('2026-01-01'), 'player1')).toBe(0.5)
    expect(matchPoints(draw('2026-01-01'), 'player2')).toBe(0.5)
  })
  it('adds 0.5 per AI kill and -1 per AI death', () => {
    const m = win('player2', '2026-01-01', { players: [
      { playerId: 'player1', aiEliminations: 2, aiDeaths: 1 },
      { playerId: 'player2', aiEliminations: 1, aiDeaths: 0 },
    ] })
    expect(matchPoints(m, 'player1')).toBe(0) // 0 + 1 - 1
    expect(matchPoints(m, 'player2')).toBe(1.5)
  })
  it('live match: kills after opponent was killed by AI do not count', () => {
    const m = win('player1', '2026-01-01', {
      players: [{ playerId: 'player1', aiEliminations: 2, aiDeaths: 0 }, { playerId: 'player2', aiEliminations: 0, aiDeaths: 1 }],
      events: [
        { type: 'ai_eliminated', playerId: 'player1', timestamp: 100 },
        { type: 'ai_attack', playerId: 'player2', timestamp: 200 },
        { type: 'ai_eliminated', playerId: 'player1', timestamp: 300 },
      ],
    })
    expect(validAiKills(m, 'player1')).toBe(1)
    expect(matchPoints(m, 'player1')).toBe(1.5)
  })
})

describe('handicap from season 2 (player1 = Stian, player2 = Espen)', () => {
  const kills = [{ playerId: 'player1', aiEliminations: 2, aiDeaths: 0 }, { playerId: 'player2', aiEliminations: 2, aiDeaths: 1 }]
  it('win: Stian 1, Espen 1.5', () => {
    expect(matchPoints(win('player1', '2026-09-01'), 'player1')).toBe(1)
    expect(matchPoints(win('player2', '2026-09-01'), 'player2')).toBe(1.5)
    expect(matchPoints(win('player2', '2026-09-01'), 'player1')).toBe(0)
  })
  it('AI kill: Stian 0.5, Espen 1; AI death still -1', () => {
    const m = win('player2', '2026-09-01', { players: kills })
    expect(matchPoints(m, 'player1')).toBe(1) // 2 * 0.5
    expect(matchPoints(m, 'player2')).toBe(2.5) // 1.5 + 2 * 1 - 1
  })
  it('draw is still 0.5 each', () => {
    expect(matchPoints(draw('2026-09-01'), 'player1')).toBe(0.5)
    expect(matchPoints(draw('2026-09-01'), 'player2')).toBe(0.5)
  })
  it('applies from the first day of season 2, never to season 1', () => {
    expect(matchPoints(win('player2', '2026-08-26T19:00:00.000Z'), 'player2')).toBe(1)
    expect(matchPoints(win('player2', '2026-08-27T19:00:00.000Z'), 'player2')).toBe(1.5)
  })
  it('pointsFor exposes the rates for display', () => {
    expect(pointsFor('player2', '2026-09-01')).toMatchObject({ win: 1.5, aiKill: 1 })
    expect(pointsFor('player1', '2026-09-01')).toMatchObject({ win: 1, aiKill: 0.5 })
  })
})

describe('playerStats', () => {
  const ms = [win('player1', '2026-01-01'), win('player2', '2026-01-02'), draw('2026-01-03'), win('player1', '2026-01-04', { duration: 0 })]
  it('counts W/L/D and points from baseline', () => {
    const s = playerStats(ms, 'player1', { baseline: HISTORICAL_POINTS })
    expect(s.wins).toBe(2); expect(s.losses).toBe(1); expect(s.draws).toBe(1)
    expect(s.points).toBe(HISTORICAL_POINTS.player1 + 2.5)
    expect(s.winRate).toBe(50)
  })
  it('ignores duration 0 in averages', () => {
    const s = playerStats(ms, 'player1')
    expect(s.timedMatches).toBe(3)
    expect(s.avgDuration).toBe(60)
  })
})

describe('streaks & timeline', () => {
  const ms = [win('player1', '2026-01-01'), win('player1', '2026-01-02'), win('player2', '2026-01-03'), win('player1', '2026-01-04'), win('player1', '2026-01-05')]
  it('current streak from newest', () => {
    expect(currentStreak(ms, 'player1')).toEqual({ type: 'win', length: 2 })
    expect(currentStreak(ms, 'player2')).toEqual({ type: 'loss', length: 2 })
  })
  it('longest streak', () => {
    expect(longestStreak(ms, 'player1', 'win').length).toBe(2)
  })
  it('timeline starts at baseline and accumulates', () => {
    const t = pointsTimeline(ms, HISTORICAL_POINTS)
    expect(t[0].player1).toBe(36)
    expect(t.at(-1).player1).toBe(40)
    expect(t.at(-1).player2).toBe(36)
  })
  it('monthly + season', () => {
    expect(monthlyBreakdown(ms)[0]).toMatchObject({ key: '2026-01', matches: 5 })
    expect(seasonStandings(ms)[0].player1.points).toBe(4)
  })
  it('seasons split by date; active season starts at 0-0', () => {
    const old = win('player1', '2026-08-25T19:00:00.000Z')
    const fresh = win('player2', '2026-08-27T19:00:00.000Z')
    expect(seasonOf(old).id).toBe('s1')
    expect(seasonOf(fresh).id).toBe('s2')
    const s2 = activeSeason(DEFAULT_SEASONS)
    expect(matchesInSeason([old, fresh], s2)).toEqual([fresh])
    expect(playerStats(matchesInSeason([old], s2), 'player1', { baseline: s2.baseline }).points).toBe(0)
  })
  it('milestone', () => {
    expect(nextMilestone(73)).toEqual({ next: 75, remaining: 2 })
  })
})
