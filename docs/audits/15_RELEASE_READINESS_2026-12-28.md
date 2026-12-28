# Disgoose release readiness

**Stand:** 28 december 2026. Deze checklist volgt op de oorspronkelijke audit en bevat alleen werk aan de bestaande app. Nieuwe productfuncties staan hier bewust niet op.

| Prioriteit | Open punt | Klaar wanneer |
|---|---|---|
| P0 | Git en productiebron gelijk trekken | Alle bestaande lokale wijzigingen zijn in beschreven commits vastgelegd, naar `origin/master` gepusht en de CI van die commits is gecontroleerd. De volgende productie-uitrol gebruikt een herhaalbaar proces met een terugvalpad. |
| P0 | Backup en herstel | De actuele Supabase-backupvoorziening en bewaartermijn zijn bevestigd; een herstel naar een geïsoleerde omgeving is geoefend en vastgelegd. De eerdere MCP-inspectie kon dit niet controleren. |
| P0 | Autorisatie in staging | Grants, RLS en Storage-regels zijn in staging gecontroleerd; routeproeven voor anonieme gebruiker, vreemde gebruiker, vriend en eigenaar bevestigen reviewzichtbaarheid en mutatierechten. Productie-schemahardening is al toegepast. |
| P1 | Zoekbetrouwbaarheid en snelheid | Een vaste set van 30–50 queries meet top-1/top-5, cold/warm p50/p95, cachehits, covers en 503-herstel. Het read-only Vercel-overzicht toonde op 28 december 15 MusicBrainz-503-fouten binnen 24 uur over eerdere deployments; dat is geen foutpercentage van de huidige versie. |
| P1 | Betrouwbare releasechecks | De volledige Playwright-suite slaagt met de CI-configuratie en sluit schoon af. De twee recente zoekcases slaagden, maar de lokale Windows-webserverafsluiting bleef hangen. |
| P1, voor bredere lancering | Toegankelijkheid, limieten en rechten | Toetsenbord/focus/contrast/schermlezer voor kernstromen zijn gecontroleerd; Vercel/Supabase-gebruik, kostenwaarschuwingen en rechten voor gespiegeld artwork zijn bevestigd. |

Zie de [zoekaudit](05_SEARCH_AND_API_AUDIT.md), [databaseaudit](06_DATABASE_AND_SECURITY_AUDIT.md), [kwaliteitspoorten](12_QUALITY_GATES.md) en [kostenaudit](10_COST_AND_SCALABILITY.md) voor de onderbouwing. GitHub-issues konden bij de vorige inspectie niet worden ingezien (`gh issue list` gaf HTTP 401); dit document claimt dus niet dat er buiten de repo geen tickets zijn.
