import React, { useEffect, useMemo, useState } from 'react'
import { useFirestore } from './hooks/useFirestore'
import { useHashRoute } from './lib/router'
import { activeSeason, matchesInSeason } from './lib/stats'
import { AppShell, ScreenMain } from './components/ui/AppShell'
import { TopBar } from './components/ui/TopBar'
import { BottomNav } from './components/ui/BottomNav'
import { Loader } from './components/ui/Primitives'
import { HomeScreen } from './screens/HomeScreen'
import { StatsScreen } from './screens/StatsScreen'
import { MatchesScreen, MatchDetailSheet } from './screens/MatchesScreen'
import { MapsScreen } from './screens/MapsScreen'
import { MatchForm } from './screens/MatchForm'
import { LiveScreen } from './screens/LiveScreen'
import { SettingsSheet } from './screens/SettingsSheet'

const TITLES = {
  home: { title: 'Settlers Tracker', subtitle: 'Stian vs Espen' },
  matches: { title: 'Kamper' },
  stats: { title: 'Statistikk' },
  maps: { title: 'Kart' },
  new: { title: 'Registrer kamp' },
  live: { title: 'Live kamp' },
}

export default function App() {
  const [tab, setTab] = useHashRoute()
  const [detail, setDetail] = useState(null)
  const [editing, setEditing] = useState(null)
  const [presetMapId, setPresetMapId] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const store = useFirestore()
  const { players, matches, maps, seasons, activeMatch, loading, error } = store

  const season = useMemo(() => activeSeason(seasons), [seasons])
  const [scope, setScope] = useState(null)
  const effScope = scope || season?.id || 'all'
  const scopedSeason = seasons.find((s) => s.id === effScope) || null
  const scopedMatches = useMemo(() => (effScope === 'all' ? matches : matchesInSeason(matches, scopedSeason)), [matches, effScope, scopedSeason])
  const seasonMatches = useMemo(() => matchesInSeason(matches, season), [matches, season])

  useEffect(() => { if (activeMatch && tab === 'home') setTab('live') }, [activeMatch?.id])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [tab])

  const openEdit = (m) => { setDetail(null); setEditing(m); setTab('new') }
  const closeForm = () => { setEditing(null); setPresetMapId(''); setTab('home') }

  const handleSave = async (data) => {
    try {
      if (editing?.id) await store.updateMatch(editing.id, data)
      else await store.addMatch(data)
      closeForm()
    } catch (e) { alert(`Kunne ikke lagre: ${e.message}`) }
  }
  const handleStartLive = async (mapId, ai) => { try { await store.startLiveMatch(mapId, ai) } catch (e) { alert(e.message) } }
  const handleEndLive = async (sec, winnerId, result) => { try { await store.endLiveMatch(sec, winnerId, result); setTab('home') } catch (e) { alert(e.message) } }
  const handleCancelLive = async () => { if (activeMatch && !window.confirm('Avbryte kampen uten å lagre?')) return; await store.cancelLiveMatch().catch(() => {}); setTab('home') }
  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ version: '3.0', exportDate: new Date().toISOString(), players, seasons, matches, maps }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `settlers-tracker-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href)
  }

  if (loading) return <AppShell><ScreenMain><Loader label="Henter kamper…" /></ScreenMain></AppShell>
  if (error) return (
    <AppShell><ScreenMain>
      <div className="card mx-auto mt-12 max-w-sm p-6 text-center">
        <h2 className="text-lg font-semibold text-danger">Tilkoblingsfeil</h2>
        <p className="mt-2 text-sm text-text-muted">{error}</p>
        <button type="button" onClick={() => window.location.reload()} className="btn btn-primary btn-block mt-4">Prøv igjen</button>
      </div>
    </ScreenMain></AppShell>
  )

  const meta = TITLES[tab] || TITLES.home
  const showBack = tab === 'new' || tab === 'live'
  const formKey = editing?.id || `new-${presetMapId}`

  return (
    <AppShell>
      <TopBar title={tab === 'new' && editing ? 'Rediger kamp' : meta.title} subtitle={meta.subtitle} onBack={showBack ? closeForm : undefined} onSettings={() => setShowSettings(true)} />
      <ScreenMain>
        {tab === 'home' && (
          <HomeScreen players={players} seasonMatches={seasonMatches} allMatches={matches} season={season} seasons={seasons} maps={maps} activeMatch={activeMatch}
            onNewMatch={() => setTab('new')} onStartLive={() => setTab('live')} onResumeLive={() => setTab('live')} onViewMatch={setDetail}
            onOpenMatches={() => setTab('matches')} onOpenStats={() => setTab('stats')} onOpenMaps={() => setTab('maps')} />
        )}
        {tab === 'matches' && <MatchesScreen matches={scopedMatches} players={players} seasons={seasons} scope={effScope} onScope={setScope} onViewMatch={setDetail} />}
        {tab === 'stats' && <StatsScreen players={players} matches={scopedMatches} allMatches={matches} seasons={seasons} scope={effScope} onScope={setScope} season={scopedSeason} maps={maps} onViewMatch={setDetail} />}
        {tab === 'maps' && <MapsScreen maps={maps} matches={matches} players={players} onAddMap={store.addMap} onPickForNew={(id) => { setPresetMapId(id); setEditing(null); setTab('new') }} />}
        {tab === 'new' && (
          <MatchForm key={formKey} players={players} maps={maps} matches={matches} initial={editing || (presetMapId ? { mapId: presetMapId } : null)} onSubmit={handleSave} onCancel={closeForm} onAddMap={store.addMap} />
        )}
        {tab === 'live' && (
          <LiveScreen players={players} maps={maps} matches={matches} activeMatch={activeMatch} onStart={handleStartLive} onEndMatch={handleEndLive} onLogEvent={store.logLiveEvent} onCancel={handleCancelLive} onAddMap={store.addMap} />
        )}
      </ScreenMain>
      <BottomNav current={tab} onChange={(t) => { if (t === 'new') { setEditing(null); setPresetMapId('') } setTab(t) }} hasActiveMatch={!!activeMatch} />
      <MatchDetailSheet match={detail} players={players} seasons={seasons} onClose={() => setDetail(null)} onEdit={openEdit} onDelete={store.deleteMatch} />
      <SettingsSheet open={showSettings} onClose={() => setShowSettings(false)} players={players} seasons={seasons} updatePlayer={store.updatePlayer} saveSeasons={store.saveSeasons} onExport={handleExport} matchCount={matches.length} />
    </AppShell>
  )
}
