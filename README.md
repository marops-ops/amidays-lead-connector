# Amidays Lead Connector

Én sentral tjeneste som mottar leads fra Meta (Facebook/Instagram Lead Ads)
og ruter dem videre til riktig kundes CRM. Bygget for gjenbrukbarhet — en ny
kunde senere er én ny rad i `lib/clients.ts`, ikke et nytt prosjekt.

Dette er **ikke** en del av `rohneselmer-crm`-repoet. Det er en egen,
selvstendig tjeneste Amidays eier.

## Status

Koden er skrevet og TypeScript-sjekket (kompilerer uten feil). Den er
**ikke** deployet eller testet mot en ekte Meta-webhook ennå. Alt merket
🔴 under må gjøres før dette fungerer i praksis.

## Sjekkliste før dette kan tas i bruk

- [ ] 🔴 Opprett et nytt GitHub-repo (f.eks. `amidays-lead-connector`), push denne koden
- [ ] 🔴 Opprett et nytt Vercel-prosjekt fra det repoet
- [ ] 🔴 Sett alle miljøvariabler fra `.env.example` i Vercel Project Settings
- [ ] 🔴 Finn RøhneSelmers Facebook Page ID og fyll inn `ROHNESELMER_PAGE_ID`
- [ ] 🔴 Opprett en System User i Amidays' Business Manager, gi den tilgang til RøhneSelmers side, generer et **"Never expire"** Page Access Token → `ROHNESELMER_PAGE_ACCESS_TOKEN`
- [ ] 🔴 Avklar `defaultLocationName`/`locationFieldName` i `lib/clients.ts` — ingest-endepunktet krever en gyldig lokasjon, og Meta-skjemaet sender den ikke automatisk
- [ ] ⚠️ Verifiser at feltnavnene i `lib/mapLeadToIngest.ts` faktisk stemmer mot RøhneSelmer sitt ingest-endepunkt (ikke bekreftet mot kildekoden ennå)
- [ ] Etter deploy: gå til Meta App Dashboard → Webhooks, legg til callback-URL (`https://<ditt-vercel-domene>/api/webhooks/meta-leadgen`) og samme verdi som `META_VERIFY_TOKEN`
- [ ] Abonner på `leadgen`-feltet for RøhneSelmers side
- [ ] Test med en ekte test-lead fra Meta sitt test-verktøy før dette går i produksjon

## Hvordan det fungerer

1. Noen fyller ut et Lead Ads-skjema på Facebook/Instagram
2. Meta sender en POST til `/api/webhooks/meta-leadgen` med kun en `leadgen_id` og hvilken side (`page_id`) leaden kom fra
3. Tjenesten slår opp `page_id` i `lib/clients.ts` for å finne riktig kunde
4. Henter full lead-data fra Meta sin Graph API med kundens Page Access Token
5. Mapper dataen til det formatet kundens CRM forventer
6. POST-er videre til kundens `/api/leads/ingest`-endepunkt

## Legge til en ny kunde senere

Legg til et nytt objekt i `CLIENTS`-arrayen i `lib/clients.ts`, og sett
tilhørende miljøvariabler i Vercel. Ingen ny Meta-app, ingen ny App Review.
