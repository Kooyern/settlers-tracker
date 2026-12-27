# Settlers Tracker

Privat hobbyapp: Stian vs Espen i Settlers 10th Anniversary. Mål: **oversikt over det vi har spilt.**

- Stack: React 19 + Vite 7 + Tailwind v4 + Firebase Firestore (prosjekt `settlers-ede0a`, config inline i `src/firebase.js`).
- Live: https://settlers-tracker.vercel.app (Vercel). Deploy-vei: se BLOCKED.md.
- `firebase.json` / `firestore.rules` er untracked — ikke rør uten beskjed.
- Poenglogikk og all statistikk = `src/lib/stats.js` (ren, testet med `npm test`). Rør aldri poengregler uten å oppdatere testene.
- Handicap fra sesong 2 (27.08.2026): Espen 1,5 per seier og 1 per AI-drap; Stian 1 og 0,5. Styres av `HANDICAP` i stats.js og gjelder også senere sesonger til den endres.
- Sesonger ligger i Firestore `settings/seasons` (`{list:[{id,name,start,end,baseline}]}`). Aktiv sesong = den uten `end`. «Start ny sesong» i innstillinger.
- Datamodell for `matches` er uendret fra v1 (se stats.js-toppen). `duration: 0` = ukjent.
- Ruting: hash (`#/matches` osv.) via `src/lib/router.js`.
- QA: `npm run build && npx vite preview` + `/browse` på 390px. Les LÆRDOM.md først.
