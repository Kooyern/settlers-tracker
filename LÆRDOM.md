# LÆRDOM — Settlers Tracker

- 2026-08-28: Firestore-kart har kategorier «Map Pack»/«Standard» (ikke seed-kategoriene «Original»/«Community Pack»). mapId i kamper peker på Firestore-doc-ID, ikke seed-ID. Les alltid kart fra Firestore; seed er kun fallback.
- 2026-08-28: Mange kamper har duration=0 (= ukjent). Behandle 0 som «ukjent», ikke som 0 minutter, i snitt og totaler.
- 2026-08-28: Prosjektet lå i ~/_archive men var i aktiv bruk (kamp 2 dager gammel). Flyttet til ~/workspace/hobby/settlers-tracker. Sjekk Firestore-data før du antar at noe er dødt.
- 2026-08-28: Tailwind v4 legger utilities i `@layer utilities`. Egen CSS UTENFOR lag (f.eks. `* { margin:0 }`, `.input { padding }`) vinner over alle utilities uansett rekkefølge → `space-y-4`/`pl-10` «virket ikke». Fiks: all egen CSS i `@layer base` / `@layer components`.
- 2026-08-28: Stian ville «tilbakestille» = ny sesong på 0–0, IKKE slette historikk. Løst med sesonger i Firestore `settings/seasons` (start/end/baseline). Sesong 1 = alt før 2026-08-28 med notatblokk-baseline 36/35.
- 2026-08-28: Deploy-vei for Settlers er Vercel fra GitHub master, men global regel = aldri git push. Alternativ: `vercel --prod` direkte fra soppenserver (krever `vercel login` av Stian). Avklares i BLOCKED.md.
- 2026-08-28: Deploy: Stian ga eksplisitt «push til github du» → pushet, Vercel live etter ~1 min. Unntak fra push-regelen gjelder KUN når han sier det i øyeblikket.
- 2026-08-28: Sesonggrense må settes ETTER siste gamle kamp, ikke «i dag»: Stian registrerte kveldens kamp med gårsdagens dato (27.08) → havnet i Sesong 1. Flyttet grensen til 27.08 i Firestore + DEFAULT_SEASONS. Sesongvelger viser hvor en kamp havnet (kampdetalj viser sesongnavn).
