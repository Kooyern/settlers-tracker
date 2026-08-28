import React, { useMemo } from 'react'

/** Two-series cumulative line chart. points: [{index, player1, player2}] */
export function LineChart({ points, players, height = 160 }) {
  const W = 360, H = height, PAD = { l: 34, r: 12, t: 10, b: 20 }
  const d = useMemo(() => {
    if (!points?.length) return null
    const ys = points.flatMap((p) => [p.player1, p.player2])
    const minY = Math.floor(Math.min(...ys)), maxY = Math.ceil(Math.max(...ys))
    const span = Math.max(1, maxY - minY)
    const n = points.length
    const x = (i) => PAD.l + (n === 1 ? 0 : (i / (n - 1)) * (W - PAD.l - PAD.r))
    const y = (v) => H - PAD.b - ((v - minY) / span) * (H - PAD.t - PAD.b)
    const path = (key) => points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(' ')
    const ticks = [minY, minY + span / 2, maxY]
    return { x, y, path, ticks, minY, maxY, last: points[n - 1] }
  }, [points, H])
  if (!d) return null
  const [p1, p2] = players
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Poengutvikling">
      {d.ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={d.y(t)} y2={d.y(t)} stroke="#2b2622" strokeDasharray="3 4" />
          <text x={PAD.l - 6} y={d.y(t) + 4} textAnchor="end" fontSize="10" fill="#85796b" className="num">{Number.isInteger(t) ? t : t.toFixed(1)}</text>
        </g>
      ))}
      <path d={d.path('player2')} fill="none" stroke={p2.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <path d={d.path('player1')} fill="none" stroke={p1.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={d.x(points.length - 1)} cy={d.y(d.last.player1)} r="4" fill={p1.color} stroke="#0b0a09" strokeWidth="2" />
      <circle cx={d.x(points.length - 1)} cy={d.y(d.last.player2)} r="4" fill={p2.color} stroke="#0b0a09" strokeWidth="2" />
      <text x={PAD.l} y={H - 5} fontSize="10" fill="#85796b">Start</text>
      <text x={W - PAD.r} y={H - 5} fontSize="10" fill="#85796b" textAnchor="end">Kamp {points.length - 1}</text>
    </svg>
  )
}

/** Stacked monthly bars: rows [{key,label,player1,player2,draws}] */
export function StackedBars({ rows, players, height = 140, labelOf = (r) => r.key }) {
  const max = Math.max(1, ...rows.map((r) => r.player1 + r.player2 + r.draws))
  const [p1, p2] = players
  return (
    <div className="flex items-end gap-1.5 overflow-x-auto pb-1 scrollbar-hide" style={{ height }}>
      {rows.map((r) => {
        const total = r.player1 + r.player2 + r.draws
        const h = (v) => `${(v / max) * (height - 44)}px`
        return (
          <div key={r.key} className="flex min-w-[26px] flex-1 flex-col items-center justify-end gap-1" title={`${labelOf(r)}: ${total} kamper`}>
            <span className="num text-[10px] text-text-muted">{total}</span>
            <div className="flex w-full flex-col-reverse overflow-hidden rounded-md" style={{ height: h(total) }}>
              <div style={{ height: h(r.player1), background: p1.color }} />
              <div style={{ height: h(r.player2), background: p2.color }} />
              <div style={{ height: h(r.draws), background: '#4a4239' }} />
            </div>
            <span className="text-[10px] text-text-muted">{labelOf(r)}</span>
          </div>
        )
      })}
    </div>
  )
}

/** Horizontal split bar (e.g. 12 vs 9 with 3 draws). */
export function SplitBar({ a, b, draws = 0, players, height = 10 }) {
  const total = a + b + draws || 1
  const [p1, p2] = players
  return (
    <div className="flex w-full overflow-hidden rounded-full bg-bg-elevated" style={{ height }}>
      <div style={{ width: `${(a / total) * 100}%`, background: p1.color }} />
      <div style={{ width: `${(draws / total) * 100}%`, background: '#4a4239' }} />
      <div style={{ width: `${(b / total) * 100}%`, background: p2.color }} />
    </div>
  )
}

export function MiniBars({ values, labels, height = 56, color = '#d9a441' }) {
  const max = Math.max(1, ...values)
  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {values.map((v, i) => (
        <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
          <div className="w-full rounded-sm" style={{ height: `${Math.max(2, (v / max) * (height - 18))}px`, background: color, opacity: v ? 0.9 : 0.25 }} />
          <span className="text-[9px] text-text-muted">{labels[i]}</span>
        </div>
      ))}
    </div>
  )
}
