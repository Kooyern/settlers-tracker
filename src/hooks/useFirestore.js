import { useCallback, useEffect, useState } from 'react'
import { db } from '../firebase'
import {
  collection, doc, onSnapshot, addDoc, updateDoc, deleteDoc, setDoc, query, orderBy,
} from 'firebase/firestore'
import { DEFAULT_MAPS, normalizeMapName } from '../data/maps'
import { DEFAULT_SEASONS } from '../lib/stats'

const DEFAULT_PLAYERS = [
  { id: 'player1', name: 'Stian', color: '#ec4899' },
  { id: 'player2', name: 'Espen', color: '#3b82f6' },
]

export function useFirestore() {
  const [players, setPlayers] = useState(DEFAULT_PLAYERS)
  const [matches, setMatches] = useState([])
  const [maps, setMaps] = useState([])
  const [seasons, setSeasons] = useState(DEFAULT_SEASONS)
  const [activeMatch, setActiveMatch] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => onSnapshot(collection(db, 'players'), (snap) => {
    if (snap.empty) {
      DEFAULT_PLAYERS.forEach((p) => setDoc(doc(db, 'players', p.id), p))
      setPlayers(DEFAULT_PLAYERS)
    } else {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      list.sort((a, b) => a.id.localeCompare(b.id))
      setPlayers(list)
    }
  }, (err) => setError(err.message)), [])

  useEffect(() => onSnapshot(query(collection(db, 'maps'), orderBy('name', 'asc')), (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    const existing = new Set(list.map((m) => normalizeMapName(m.name)))
    const missing = DEFAULT_MAPS.filter((m) => !existing.has(normalizeMapName(m.name)))
    missing.forEach((m) => setDoc(doc(db, 'maps', m.id), m, { merge: true }))
    setMaps([...list, ...missing].sort((a, b) => (a.sortName || a.name || '').localeCompare(b.sortName || b.name || '')))
  }, (err) => console.error('maps', err)), [])

  useEffect(() => onSnapshot(query(collection(db, 'matches'), orderBy('date', 'desc')), (snap) => {
    setMatches(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    setLoading(false)
  }, (err) => { setError(err.message); setLoading(false) }), [])

  useEffect(() => onSnapshot(doc(db, 'settings', 'seasons'), (snap) => {
    if (snap.exists() && Array.isArray(snap.data().list) && snap.data().list.length) setSeasons(snap.data().list)
    else setDoc(doc(db, 'settings', 'seasons'), { list: DEFAULT_SEASONS }).catch(() => {})
  }, (err) => console.error('seasons', err)), [])

  useEffect(() => onSnapshot(doc(db, 'liveMatch', 'current'), (snap) => {
    setActiveMatch(snap.exists() ? { id: snap.id, ...snap.data() } : null)
  }, (err) => console.error('live', err)), [])

  const addMatch = useCallback(async (data) => {
    const m = { ...data, date: data.date || new Date().toISOString(), createdAt: new Date().toISOString() }
    const ref = await addDoc(collection(db, 'matches'), m)
    return { id: ref.id, ...m }
  }, [])
  const updateMatch = useCallback((id, updates) => updateDoc(doc(db, 'matches', id), { ...updates, updatedAt: new Date().toISOString() }), [])
  const deleteMatch = useCallback((id) => deleteDoc(doc(db, 'matches', id)), [])
  const updatePlayer = useCallback((id, updates) => updateDoc(doc(db, 'players', id), updates), [])
  const saveSeasons = useCallback((list) => setDoc(doc(db, 'settings', 'seasons'), { list }), [])

  const addMap = useCallback(async ({ name, category = 'Map Pack' }) => {
    const m = { name: name.trim(), category, sortName: normalizeMapName(name), createdAt: new Date().toISOString() }
    const ref = await addDoc(collection(db, 'maps'), m)
    return { id: ref.id, ...m }
  }, [])
  const deleteMap = useCallback((id) => deleteDoc(doc(db, 'maps', id)), [])

  const startLiveMatch = useCallback(async (mapId, aiColors = ['white', 'black', 'yellow', 'red']) => {
    const data = {
      mapId, startedAt: new Date().toISOString(), events: [],
      players: players.map((p) => ({ playerId: p.id })), status: 'active', aiColors, aiCount: aiColors.length,
    }
    await setDoc(doc(db, 'liveMatch', 'current'), data)
  }, [players])

  const logLiveEvent = useCallback(async (event) => {
    if (!activeMatch) return
    await updateDoc(doc(db, 'liveMatch', 'current'), { events: [...(activeMatch.events || []), event] })
  }, [activeMatch])

  const endLiveMatch = useCallback(async (elapsedSeconds, winnerId, result = 'win') => {
    if (!activeMatch) return
    const ev = activeMatch.events || []
    const stats = players.map((p) => ({
      playerId: p.id,
      aiEliminations: ev.filter((e) => e.type === 'ai_eliminated' && e.playerId === p.id).length,
      aiDeaths: ev.some((e) => e.type === 'ai_attack' && e.playerId === p.id) ? 1 : 0,
    }))
    const m = {
      mapId: activeMatch.mapId,
      mapName: maps.find((x) => x.id === activeMatch.mapId)?.name || '',
      duration: Math.round(elapsedSeconds / 60),
      winnerId: result === 'draw' ? null : winnerId, result,
      players: stats, events: ev, notes: '',
      date: new Date().toISOString(), createdAt: activeMatch.startedAt, isLiveMatch: true,
      aiColors: activeMatch.aiColors || [], aiCount: activeMatch.aiCount || 0,
    }
    await addDoc(collection(db, 'matches'), m)
    await deleteDoc(doc(db, 'liveMatch', 'current'))
  }, [activeMatch, players, maps])

  const cancelLiveMatch = useCallback(() => deleteDoc(doc(db, 'liveMatch', 'current')), [])

  return {
    players, matches, maps, seasons, activeMatch, loading, error,
    addMatch, updateMatch, deleteMatch, updatePlayer, saveSeasons,
    addMap, deleteMap, startLiveMatch, logLiveEvent, endLiveMatch, cancelLiveMatch,
  }
}
