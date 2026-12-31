# Luisterstatistieken voor Disgoose

Bevestigde productspecificatie uit de grillingsessies en Wayfinder-besluiten, inclusief trackselectie, privétoevoegingen, bestandsimport en vrijgavecriteria voor sync. Werkbranch `feature/listening-statistics` vanaf `development`. Onderzoek bijgewerkt op 31 december 2026.

## Probleem en belofte

Wie vinyl draait en daarnaast streamt, ziet in een streamingoverzicht maar een deel van het luistergedrag. De omweg is om dezelfde plaat ook op Spotify af te spelen. Disgoose moet de fysieke luisterbeurt snel vastleggen en die samen met beschikbare streaminghistorie in één privéoverzicht laten zien. De eerste doelgroep draait regelmatig platen en gebruikt daarnaast een streamingdienst.

Een luisterbeurt is een herhaalbare gebeurtenis. Een rating is het oordeel van een gebruiker over een album. Iemand kan dezelfde plaat tien keer loggen en één beoordeling behouden. Spotify, Apple Music en stats.fm houden hun eigen registratie. Disgoose gebruikt voor de gecombineerde cijfers eigen luistergegevens en toegestane importbronnen.

## Productfasen

| Fase | Inhoud | Voorwaarde |
| --- | --- | --- |
| Besloten vinylbeta | Snel loggen, herstellen en verwijderen. Privéoverzicht met filter op periode en bron. Spotify-import testen met fictieve bestanden. | 5 tot 10 plaatluisteraars die ook streamen. |
| Eerste gecombineerde versie | Vinyl naast muziek uit Spotify Extended Streaming History. | Toets het beoogde gebruik, valideer representatieve exports en sla gegevens pas op na bevestiging van de importpreview. |
| Apple Music | Gevalideerde Daily Tracks als tweede bestandsbron, met bruikbare totalen op dagniveau. | Valideer bestandsvarianten, daggrenzen en meeteenheden en toets het toegestane gebruik. |
| Automatische sync per provider | Nieuwe afzonderlijke luisterbeurten ophalen met een betrouwbaar tijdstip. | Vereist toestemming, productietoegang en geslaagde vrijgavetests per provider. Voor Apple ontbreekt voorlopig een geschikte syncbron. |

De oorspronkelijke route waarbij een fysieke luisterbeurt als stream bij een aanbieder zou worden geregistreerd valt af. De geraadpleegde geschiedenis-API’s documenteren leesfuncties en geen registratie van een externe luisterbeurt. Geautomatiseerde playback om tellers te verhogen is bovendien in strijd met platformregels. [Spotify Recently Played](https://developer.spotify.com/business/documentation/web-api/reference/get-recently-played) · [Spotify over kunstmatige streams](https://artists.spotify.com/artificial-streaming) · [Apple Music History](https://developer.apple.com/documentation/applemusicapi/history) · [Apple Media Services-voorwaarden](https://www.apple.com/nl/legal/internet-services/itunes/nl/terms.html)

## Vinyl loggen

- Een album krijgt de aparte actie **Geluisterd**. **Hele plaat geluisterd** blijft de snelle route en gebruikt standaard **nu**. **Nummers kiezen** opent voor elke nieuwe sessie met lege checkboxen. De gebruiker vinkt alleen aan wat die heeft geluisterd. Ieder vinkje telt bij het opslaan als één trackbeurt. Een herhaling binnen dezelfde sessie of een luisterbeurt van een deel van één track heeft in deze versie geen aparte invoer. Een halve of kwart plaat is geen aparte registratie.
- De gebruiker kan een datum in het verleden kiezen en eigen sessies bekijken, corrigeren en verwijderen. Een correctie werkt door in de statistieken. De actie verandert geen rating, Want to listen-item of feedbericht.
- Een volledige sessie kan aan een album worden gekoppeld zonder een exacte editie. Toon nummers in trackstatistieken zodra de gebruiker een betrouwbare tracklijst heeft bevestigd.
- De tracklijst volgt de gekozen persing. **Alles** vinkt de getoonde nummers aan. **Kant A** of **LP 1** vinkt de bijbehorende nummers aan wanneer de bron die indeling betrouwbaar levert. De gebruiker kan elk vinkje aanpassen vóór het opslaan. Daardoor werkt ook een sessie met twee losse nummers op verschillende kanten. Disgoose onthoudt per gebruiker en album de laatst gebruikte persing en laat die bovenaan wisselen.
- Voor bevestigde nummers is de opgetelde catalogusduur of zelf ingevoerde speelduur een **schatting** van de vinylminuten. Een bevestigd nummer met onbekende duur telt als trackbeurt en levert geen minuten op. De totale luistertijd kan dus deels onbekend zijn. Een albumsessie zonder bevestigde nummers telt op album- en artiestniveau mee.
- Een herhaalde draai is een nieuwe sessie. Een technische retry van dezelfde registratie levert één sessie op.

## Statistieken en betekenis

Het privéoverzicht toont topartiesten, topalbums en topnummers. De standaardperiode is de afgelopen vier weken. Daarnaast zijn er de afgelopen week, zes maanden, een jaar en alle beschikbare historie. Per bron zijn de vroegste en laatste bekende datum zichtbaar, met een importdatum en een label voor bekende hiaten of beperkingen. De gebruiker kan alles bekijken of filteren op vinyl en elke beschikbare streamingbron.

| Maatstaf | Betekenis |
| --- | --- |
| Beluisterde minuten | Standaardrangschikking. Tel gemeten streamingduur en herkenbaar geschatte vinylminuten op waar de cataloguskoppeling betrouwbaar is. |
| Sessies | Aantal handmatig gelogde albumsessies, inclusief deelsessies of sessies zonder bekende luisterduur. |
| Trackbeurten | Eén trackbeurt per aangevinkt vinylnummer in een sessie. Nummers met onbekende speelduur tellen hierin mee. Toon streamingbeurten afzonderlijk, inclusief eventuele korte luisterbeurten. Toon een gevalideerd Apple-dagtotaal op dagniveau. |
| Tijd zonder catalogusmatch | Blijft in het gemeten brontotaal en is herkenbaar als nog niet gekoppeld. Die tijd komt pas in een gecombineerde artiest-, album- of trackrangschikking als de relevante match betrouwbaar is. |

Een Spotify-regel van 20 seconden voegt 20 seconden toe. Een bevestigde vinylkant met 18 minuten catalogusduur voegt 18 geschatte minuten toe. Een onbekende kant blijft een getelde albumsessie zonder verzonnen trackbeurten. Een bron met oudere historie mag geen indruk van volledige dekking geven. Gebruik in de app voor het totale overzicht daarom **alle beschikbare historie**.

Gebruik rollende perioden met de lokale kalender van de gebruiker en een vaste UTC-opslag van de gebeurtenistijd wanneer die bekend is. Behoud op dagniveau aangeleverde data op dagniveau. Maak in drill-down duidelijk welke bronnen en welke geschatte tijd een rang hebben beïnvloed.

## Bestandsimport

De preview toont herkende bestanden, het werkelijke datumbereik, brondekking, aantallen geldige en overgeslagen regels met redenen, bekende overlap en ontbrekende duur of catalogusmatches. Bij Apple toont de preview ook de meeteenheden. Sla geldige regels pas op na expliciete bevestiging. Een preview of annulering levert geen luistergegevens op.

### Spotify Extended Streaming History

- Accepteer alleen muziek uit **Extended Streaming History**, als originele ZIP of losse JSON-bestanden. Herken de data aan gevalideerde inhoud en schema. Sla irrelevante archiefbestanden over en meld herkenbare, niet-ondersteunde invoer, zoals de gewone Account data-export, niet-muziek en bestanden van andere diensten.
- Behoud het eindtijdstip in UTC, de oorspronkelijke tijdprecisie, afgespeelde milliseconden en de track-URI waar aanwezig. Onderscheid nul, onbekende en ongeldige duur. Toon onbekende duur apart van de minutentop. Gemeten tijd van herkende muziek zonder betrouwbare catalogusmatch kan wel in het brontotaal staan.
- Sluit door Spotify gemarkeerde privésessies standaard uit. Toon hun aantal, meld onzekerheid over de betekenis of dekking van de markering en neem ze alleen mee als de gebruiker er voor die import expliciet voor kiest. [Choose the first Spotify file-import contract](https://github.com/hamminksolutions/disgoose/issues/53) · [Spotify-exportvelden](https://support.spotify.com/us/article/understanding-your-data/)

### Apple Music Daily Tracks

- Accepteer na validatie `Apple Music - Play History Daily Tracks.csv`, los of in de **Apple Media Services-ZIP**. Als de ZIP geen eenduidig ondersteunde CSV bevat, toon dan welk bestand nodig is. Andere Apple-exportbestanden vereisen een aparte validatie voordat ze worden ondersteund.
- Gebruik Apple-totalen op dagniveau in het gecombineerde overzicht als dekking, daggrens, tijdsbasis, meeteenheid en cataloguskoppeling betrouwbaar zijn en het gebruik is toegestaan. Toon de Apple-dekking apart. Bewaar onzekere gegevens waar zinvol als broninformatie. Behoud de precisie van een dagtotaal en neem alleen bekende luisterduur op in de minutentop. [Decide the Apple Music import and synchronization scope](https://github.com/hamminksolutions/disgoose/issues/56) · [Apple-data downloaden](https://support.apple.com/nl-nl/102208)

### Vrijgave voor echte exports

Begin met synthetische testbestanden. Leg vóór het verwerken van echte voorbeelden vast wat is toegestaan voor bestandsimport, bewaring, verwijdering en privéstatistieken naast vinyl. Documenteer het privacydoel, de grondslag en eventueel vereiste toestemming van de provider. Voer de gecontroleerde validatie daarna uit met goedgekeurde voorbeelden in een afgeschermde omgeving.

- **Bronformaat.** Controleer voor Spotify veldnamen en tijdprecisie, duur, muziekidentifiers, privésessiemarkeringen en gesplitste exports aan de hand van representatieve bestanden en hun readme. Controleer voor Apple het CSV-schema, regionale datumvarianten, daggrens en tijdsbasis, trackidentifiers, eenheden voor aantallen en de betekenis van eventuele duur. Test onder meer ontbrekende waarden, nul, korte beurten en hernoemde bestanden.
- **Bestandsverwerking.** Begrens gecomprimeerde en uitgepakte grootte, bestandsaantal en verwerkingstijd. Test versleutelde, geneste en beschadigde archieven. Weiger onveilige bestanden en onherkenbare formaten. Vergelijk bekende aantallen en minuten vóór en na bevestiging en controleer dat annuleren niets toevoegt.
- **Herimport en privacy.** Test herhaalde en gelijktijdige imports, overlap en legitieme herhalingen. Controleer met twee accounts wie een import mag bekijken en beheren. Houd ruwe exports uit logs, openbare issues en ontwikkeltools. Ruim tijdelijke bestanden op na bevestiging, annulering of verlopen van de preview. Test dat verwijdering de statistieken herberekent en onafhankelijke brongegevens behoudt.

Geef echte imports per provider pas vrij nadat toegestaan gebruik, geteste bestandsvarianten en geslaagde acceptatietests zijn vastgelegd. De vinylbeta en tests met fictieve bestanden kunnen eerder starten. [Choose the first Spotify file-import contract](https://github.com/hamminksolutions/disgoose/issues/53) · [Decide the Apple Music import and synchronization scope](https://github.com/hamminksolutions/disgoose/issues/56)

## Luisterhistorie ontdubbelen en combineren

Een luisterbeurt is één echte afspeelbeurt. Een cataloguskoppeling bepaalt aan welke opname, welk album of welke artiest die beurt bijdraagt. Bewaar bron, accountherkomst voor zover nodig en toegestaan, tijdsprecisie, meeteenheid en import- of syncreferentie als bewijs voor de bijdrage.

| Situatie | Verwachte bijdrage |
| --- | --- |
| Hetzelfde geaccepteerde bestand wordt opnieuw geïmporteerd. | Nul extra beurten en minuten. Bevestigt de gebruiker later de opt-in voor eerder overgeslagen privésessies, dan worden alleen nieuw toegestane regels één keer toegevoegd. |
| Compatibele exports van hetzelfde provideraccount overlappen aantoonbaar. | Vergelijk exact genormaliseerde observaties op brontijd met oorspronkelijke precisie, betrouwbare trackidentiteit en gerapporteerde duur waar beschikbaar. Neem per identieke observatie het hoogste aantal in de vergelijkbare overlap. Twee en drie identieke regels worden dus drie beurten. Toon onzekerheid over account, periode of match in de preview en onderscheid onopgeloste overlap van gecontroleerde totalen. |
| Een import en sync van dezelfde provider beschrijven aantoonbaar dezelfde afspeelbeurt. | Tel één beurt en gebruik eventueel gemeten duur één keer. Bewaar beide toegestane bronreferenties. Een vergelijkbare titel of een nabij tijdstip is onvoldoende. |
| Spotify, Apple Music en vinyl leveren elk een beurt voor dezelfde betrouwbaar geïdentificeerde opname. | Bij toegestaan gecombineerd gebruik kunnen drie afzonderlijke beurten bijdragen aan dezelfde track in de toplijst. Houd onzekere versies apart en groepeer albums op de bestaande MusicBrainz-releasegroep. Historische overlap tussen bronnen blijft zichtbaar. Zelf markeren kan later. |
| Een Apple-dagtotaal van 240 seconden omvat aantoonbaar twee losse beurten van samen 120 seconden. | Gebruik voor de overlap eenmaal 240 seconden. Bewaar de losse bronrecords met hun eigen tijdsprecisie. Controleer dekking en tijdsbasis voordat je overlap vaststelt. |

Herbereken na bronverwijdering op basis van het resterende, toegestane bewijs. Een bijdrage kan dus blijven bestaan via een onafhankelijke bron, met onbekende duur als het verwijderde record de enige duurmeting bevatte. [Choose how imported listening histories combine](https://github.com/hamminksolutions/disgoose/issues/54)

## Vrijgavecriteria voor automatische sync

Beslis per provider. De eerste mogelijke Spotify-sync voegt recente beurten toe zodra de pilot bevestigt dat elke getelde observatie één echte beurt met betrouwbaar afspeeltijdstip vertegenwoordigt. Spotify kan zo naast vinyl beschikbaar komen. De gedocumenteerde Apple-bronnen geven tracklijsten of periodesamenvattingen. Apple-sync blijft uit totdat een toegestane bron afzonderlijke, gedateerde beurten inclusief herhalingen betrouwbaar kan leveren. [Spotify Recently Played](https://developer.spotify.com/business/documentation/web-api/reference/get-recently-played) · [Apple Recently Played Tracks](https://developer.apple.com/documentation/applemusicapi/get-v1-me-recent-played-tracks) · [Apple Replay](https://developer.apple.com/documentation/applemusicapi/get-the-user%27s-replay-data)

Toon bron, laatste geslaagde sync, bekende hiaten en onbekende luisterduur. Gebruik gemeten luisterduur wanneer beschikbaar. Voor een aantoonbare match kan de duur uit een toegestane export één keer meetellen. Catalogusduur vult ontbrekende luisterduur bij streaming niet aan. Houd de herkomst van bestanden en sync apart. Een gecombineerd Spotify- en Apple Music-overzicht vereist dat beide providers het exacte gebruik toestaan.

| Provider | Toestemming, toegang en gebruikersautorisatie |
| --- | --- |
| Spotify | Documenteer toestemming vóór een gesloten pilot voor de beoogde verzameling, achtergrondtoegang, endpoints, bewaring en eventuele vergelijking met exports. Gebruik een goedgekeurd appniveau en goedgekeurde, geïnformeerde deelnemers. Vereis voor productie goedgekeurde Spotify Business-toegang tot het endpoint en schriftelijke Spotify-toestemming voor ophalen op de achtergrond, opslag, bewaartermijn en privéstatistieken naast vinyl en toegestane imports. Laat de gebruiker het juiste account autoriseren met minimale rechten, waaronder `user-read-recently-played` voor Recently Played. |
| Apple Music | Verkrijg vóór elke fase schriftelijke Apple-bevestiging voor het exacte pilot- of productiegebruik, inclusief endpoints, achtergrondtoegang, opslag, bewaring, privéstatistieken en beoogde combinaties met vinyl of imports. Verifieer productietoegang tot de toegestane bron met de goedgekeurde app en ontwikkelaarstoken. Vereis Apple Music-autorisatie voor het juiste account via MusicKit. Sign in with Apple alleen volstaat hiervoor niet. |

Start met fictieve records en gesimuleerde autorisatie. Voer echte pilots pas na toestemming uit in een afgeschermde omgeving.

1. **Dekking en vertraging.** Test zeven dagen met minstens drie goedgekeurde accounts. Vergelijk met een onafhankelijke registratie van vooraf afgesproken reguliere beurten. Minstens **95%** verschijnt binnen **24 uur** na de beurt, met **nul dubbeltellingen en nul verkeerde accountkoppelingen**. Leg de noemer, resultaten per account, missende beurten en vertraging vast. Test herhalingen, meerdere apparaten, offline luisteren, vertraagde gegevens en lokale daggrenzen. Documenteer de dekking voor korte of overgeslagen beurten.
2. **Ophalen en herstellen.** Test ophalen buiten de actieve sessie voor zover toegestaan, gelijke tijdstippen, overlappende ophaalrondes, paginering met veranderende resultaten, beperkte historie, verzoeklimieten en onderbroken ophaalrondes. Respecteer bij Spotify `Retry-After` op HTTP 429. Verplaats de opgeslagen syncpositie pas na geslaagd lezen en opslaan. Test zichtbare hiaten en herstel zonder verlies of extra tellingen.
3. **Telregels en accountisolatie.** Controleer dat echte herhalingen blijven staan, aantoonbare overlap met imports één keer meetelt en bronduur onbekend blijft als meting ontbreekt. Neem Apple-dagtotalen mee in de Apple-overlaptest. Test juiste accountkoppeling, opnieuw verbinden met een ander account, verlopen tokens, tokenvernieuwing waar van toepassing en mislukte of ingetrokken autorisatie.
4. **Ontkoppelen en verwijderen.** Stop na intrekking of ontkoppeling met ophalen en voorkom dat lopend of gepland werk alsnog gegevens toevoegt. Test herberekening en behoud van onafhankelijk toegestane gegevens. Voor Spotify geldt de toepasselijke termijn van vijf dagen voor het verwijderen van de betrokken Spotify-persoonsgegevens. Volg voor Apple de goedgekeurde bewaartermijnen en toepasselijke privacyvereisten. [Spotify Developer Terms](https://developer.spotify.com/business/documentation/terms) · [Apple Developer Program License Agreement](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/)

Geef sync pas vrij bij een geschikte bron, vastgelegde productietoestemming en een geslaagde pilot inclusief bovenstaande tests. De pilot onderbouwt alleen de afgesproken dekking. Afzonderlijk goedgekeurde bestandsimport blijft bruikbaar als sync uitstaat. [Decide when Spotify synchronization can ship](https://github.com/hamminksolutions/disgoose/issues/55) · [Decide the Apple Music import and synchronization scope](https://github.com/hamminksolutions/disgoose/issues/56)

## Catalogus en technische inpassing

- De huidige albumcache gebruikt `albums.mb_release_group_id` als gedeelde albumidentiteit. Die releasegroep is bruikbaar voor albumtotalen. De tracklijst hoort bij de concrete MusicBrainz-release, bijvoorbeeld een Europese vinylpersing. Toon formaat, jaar, label of barcode als die helpen om persingen te onderscheiden. Laad de tracks per medium via `GET /ws/2/release/{releaseMbid}?inc=recordings&fmt=json`. Gebruik de trackvolgorde en label een kant alleen als de indeling bekend is. Laat de gebruiker de gekozen persing bevestigen. [MusicBrainz releasegroepering](https://musicbrainz.org/doc/Release_Group) · [MusicBrainz API](https://musicbrainz.org/doc/MusicBrainz_API) · [Zoekvelden voor releases](https://musicbrainz.org/doc/MusicBrainz_API/Search/ReleaseSearch)
- De MusicBrainz-track-ID identificeert de positie op deze uitgave. De recording-ID helpt dezelfde opname over uitgaven heen herkennen. Bewaar bij een sessie de gekozen release, de bevestigde trackselectie en de gebruikte duur, voor zover beschikbaar. Een cataloguscorrectie of wissel van persing herschrijft eerdere sessies niet stilzwijgend. [MusicBrainz Track](https://musicbrainz.org/doc/Track) · [MusicBrainz Recording](https://musicbrainz.org/doc/Recording)
- Een MusicBrainz-album werkt voor vinylregistratie ook als `albums.spotify_id` leeg is. Een bevestigd nummer zonder streamingmatch telt als vinyltrackbeurt in Disgoose en als geschatte vinylminuten wanneer de speelduur bekend is. De import kan later een betrouwbare match toevoegen. Tot dan kunnen de vinyl- en streamingtrack los in de toplijst voorkomen.
- Koppel op betrouwbare bronidentifiers en waar beschikbaar op gevalideerde MusicBrainz-identiteiten. ISRC kan een aanwijzing zijn en kan ambigu blijken. Alleen een overeenkomst op artiest en titel is onvoldoende bij remasters, liveversies, compilaties of gelijknamige nummers. Houd een bronrecord bij twijfel ongekoppeld. Voeg gecombineerde tijd pas toe op het niveau waarvoor de match betrouwbaar is.
- Gebruik afzonderlijke, aan de eigenaar gekoppelde registraties voor luistersessies met eventueel bevestigde nummers en voor geïmporteerde gebeurtenissen met bron en importreferentie. Maak tijd, nauwkeurigheid, bron en cataloguskoppeling expliciet in de gegevens. De statistieken blijven herberekenbaar als iemand een sessie wijzigt of brongegevens verwijdert.
- Huidige `ratings` en `getRatingInsights` meten beoordelingen. `rating_activity_events` is de sociale geschiedenis van beoordelingen. `want_to_listen` is een voornemenslijst. Geen van deze drie biedt aantoonbare luisterhistorie en ze worden niet terugwerkend omgezet.
- Gebruikers moeten hun eigen data kunnen inzien, exporteren en verwijderen. Sluit aan bij de bestaande account-export en accountverwijdering. Test server-side eigenaarschap en database-isolatie tussen twee gebruikers. Deel luistersessies en toplijsten standaard nergens in profiel of activiteitenfeed.
- Verwerk alleen de velden die nodig zijn voor herkenning, data, tijd, bron en duur. Bewaar geen IP-adres, useragent, onbehandeld archief of accountnaam uit een Spotify-export voor deze functie. Maak bestanden begrensd en verwerp beschadigde of misleidende archieven. Geef een gebruiker inzage in wat is opgeslagen en wat er bij verwijderen of ontkoppelen gebeurt. Muziekvoorkeuren kunnen persoonlijk zijn en rechtvaardigen geen secundaire profilering of advertentiegebruik. [AVG, artikelen 5, 6, 13, 17, 20, 25 en 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/)

### Voorbeeld met IGOR

De Europese Columbia-vinylpersing uit 2019 met barcode `190759652213` vermeldt **BOYFRIEND** op A4 met een speelduur van 3:57. De gecontroleerde Spotify-editie toont op positie 4 **Exactly What You Run From You End Up Chasing** met een duur van 0:14. Wie A4 op die LP aanvinkt, registreert in Disgoose één vinyltrackbeurt voor **BOYFRIEND** met 3:57 geschatte tijd. De gelijke positie is geen grond voor een koppeling met het interlude. [MusicBrainz vinylpersing](https://musicbrainz.org/release/a8a67012-0aa4-4a41-a9d7-f1c4f32414c3) · [Gecontroleerde Spotify-editie](https://open.spotify.com/embed/album/5zi7WsKlIiUXv09tbGLKsE)

### Privétoevoegingen bij ontbrekende catalogusgegevens

- Ontbreekt een nummer op de gevonden persing of staat de juiste persing niet in MusicBrainz, dan kan de gebruiker een privétrack met een titel en optionele speelduur aan het album toevoegen. De track is opnieuw selecteerbaar bij latere sessies en begint ongevinkt.
- Ontbreekt het album in MusicBrainz, dan kan de gebruiker een privé-album aanmaken met artiest en albumtitel en daar desgewenst privétracks aan toevoegen. Dat album kan meteen als albumsessie worden gelogd, ook wanneer de tracklijst nog leeg is.
- Privé-albums en privétracks hebben een eigen interne identiteit en zijn alleen beschikbaar voor hun eigenaar. Ze wijzigen de gedeelde catalogus niet en horen bij de eigen statistieken, export en accountverwijdering. Een privétrack krijgt niet automatisch een catalogus- of streamingmatch op basis van titel.
- Een albumsessie zonder bevestigde nummers blijft beschikbaar als de juiste tracklijst ontbreekt.

## Voorwaarden, kosten en intellectuele eigendom

| Onderwerp | Implicatie voor Disgoose |
| --- | --- |
| Spotify API en prijs | Personal is niet-commercieel. Business is toegankelijk voor geregistreerde ondernemingen om aan te vragen, met bedrijfsverificatie en review van de concrete toepassing. De eerdere eis van 250.000 maandgebruikers is afgeschaft. Op de openbare Business-pagina is geen vast tarief per aanvraag of stream gevonden. Reken niet op toelating of een bepaald contract. [Spotify-aankondiging van 8 december 2026](https://developer.spotify.com/blog/2026-12-08-updates-to-spotify-for-developers) · [Business](https://developer.spotify.com/business) |
| Spotify gecombineerde toplijsten | De gepubliceerde voorwaarden binden nieuwe developers bij registratie en bestaande vanaf 7 januari 2027. De Developer Policy beperkt analyse voor afgeleide luister- en gebruiksstatistiek, noemt het combineren met andere diensten en begrenst betaalde functies waarin Spotify een materiële rol speelt. Een werkende API-koppeling geeft geen toestemming voor dit product. Vraag bevestiging voor de concrete weergave, opslag en eventuele betaalgrens voordat dit een live koppeling of commercieel aanbod wordt. [Spotify Developer Policy, III en IV](https://developer.spotify.com/business/documentation/policy) |
| Apple MusicKit | Het Developer Program kost volgens Apple $99 per jaar of een lokaal bedrag. Er is geen openbaar tarief per API-call gevonden. MusicKit is bedoeld voor toegang tot Apple Music-abonnementen en legt beperkingen op aan monetisatie en gebruik van gebruikersmetadata. Laat een betaalde combinatie en opslag/sync toetsen. [Apple-lidmaatschap](https://developer.apple.com/help/account/membership/program-enrollment/) · [MusicKit-voorwaarden](https://developer.apple.com/support/terms/apple-developer-program-license-agreement/) |
| Upload van eigen bestanden | Recht op dataportabiliteit is geen algemene licentie voor ieder bestandsonderdeel of commercieel hergebruik. Beoordeel bronvoorwaarden, noodzakelijke metadata en verwerkingsgrondslag voor upload apart van OAuth. Begin de vinylbeta desgewenst zonder echte streamingdata en gebruik fictieve bestanden voor de importer zolang de beoordeling loopt. [AVG, artikel 20](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/) · [Spotify Developer Terms](https://developer.spotify.com/terms) · [Apple-data downloaden](https://support.apple.com/nl-nl/102208) |
| MusicBrainz en artwork | Kerngegevens hebben een andere licentie dan aanvullende data. Voor commercieel gebruik van de publieke webservice zijn er aparte MetaBrainz-plannen. De beschikbaarheid van een cover verleent op zichzelf geen commerciële artworklicentie. Controleer bron en gebruik van catalogusvelden en covers voordat eigen collectie-inzichten betaald worden. De nieuwe statistiekpagina kan ook zonder coverart worden getest. [MusicBrainz-datalicentie](https://musicbrainz.org/doc/About/Data_License) · [Webservice en commercieel gebruik](https://musicbrainz.org/doc/MusicBrainz_API/FAQ) · [MetaBrainz-accounttypen](https://metabrainz.org/supporters/account-type) · [Cover Art Archive](https://musicbrainz.org/doc/Cover_Art_Archive/) |
| Stats.fm, octroi en merk | Een openbare, geïndexeerde naamzoeking op StatsFM B.V. en Spotistats leverde geen verifieerbare octrooipublicatie op. Dat is geen vrijgave. Claims kunnen onder een andere houder of in andere landen staan en aanvragen worden doorgaans pas na achttien maanden openbaar. Laat bij concrete twijfel de definitieve werking en beoogde landen toetsen. Gebruik eigen schermen, teksten en merkuitwerking. Bekijk ook de merkpositie van Disgoose. [Stats.fm-voorwaarden](https://web.stats.fm/terms) · [WIPO-richtlijn voor octrooivrijheid](https://www.wipo.int/edocs/pubdocs/en/wipo_pub_1062.pdf) · [EOV artikel 93](https://www.epo.org/en/legal/epc/2020/a93.html) · [HvJ over softwarefunctionaliteit](https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A62010CJ0406) · [BOIP merken](https://www.boip.int/en/entrepreneurs/trademarks/register-a-benelux-trademark) |

De voornaamste commerciële onzekerheid is de toegestane toepassing van providerdata, gevolgd door catalogus- en artworkrechten. Neem bij een betaald voorstel ook ingest, opslag, ondersteuning en provider- of cataloguslicenties mee in de kostprijs. Bestaande functies of prijzen van stats.fm bewijzen geen toestemming voor Disgoose. [stats.fm Plus](https://support-new.stats.fm/hc/en-us/articles/59061952363161-About-stats-fm-Plus)

## Beta en betaalhypothese

Test twee weken met 5 tot 10 gebruikers die zowel platen draaien als streamen. Vraag ze de normale luistergewoonten aan te houden. Bekijk of ze kunnen loggen zonder extra Spotify-playback, of ze de actie spontaan opnieuw gebruiken en of ze begrijpen hoe een kant en geschatte minuten meetellen.

Meet het tweede-weekgebruik op basis van vrijwillige sessies. Een eerste positief signaal is dat minstens de helft in week twee opnieuw logt én minstens drie mensen een concreet betaalvoorstel kiezen. Toon **€3,99 per maand** als enquêteaanbod voor eigen collectie-inzichten en periodevergelijkingen. Er is geen afschrijving, inschrijving of vaste lanceringprijs. Geef de deelnemers de mogelijkheid om te vertellen welke waarde hen wel of niet zou laten betalen. Deze kleine test stuurt de volgende investering en zegt weinig over de marktbrede conversie.

## Acceptatiecriteria voor de eerste testversie

1. De gebruiker logt vanuit een album in enkele tikken een complete sessie en kan daarna een tweede sessie opslaan op hetzelfde album. De bestaande rating, Want to listen-lijst en activiteitenfeed blijven zoals ze waren.
2. De gebruiker kiest één keer een persing en kan die in een nieuwe sessie wisselen. **Nummers kiezen** begint elke sessie met lege checkboxen, ook bij een onthouden persing. Twee losse vinkjes leveren precies twee trackbeurten op, ongeacht hun positie op de plaat. Een LP- of kantknop werkt als voorselectie over de bijbehorende fysieke tracks. De gecontroleerde *IGOR*-persing toont **BOYFRIEND** en registreert die als vinyltrackbeurt zonder streamingmatch. Een plaat zonder Spotify-ID blijft logbaar.
3. Geschatte vinylminuten, gemeten streamingminuten, vinylsessies en trackbeurten zijn te onderscheiden. De vijf periodes en bronfilters sluiten aan op de opgeslagen gegevens. Een latere correctie of verwijdering past relevante ranglijsten aan.
4. Met fictieve Spotify-exportregels toont de importpreview dekking, overlap, privésessies en ontbrekende matches. Bevestiging slaat alleen geldige en toegestane regels op. Herimport volgt de afgesproken ontdubbelregels en behoudt legitieme herhalingen. Ongekoppelde minuten blijven in het brontotaal.
5. Een gebruiker kan geen luistersessies, importgegevens, privé-albums of privétracks van een ander zien of bewerken. Vanuit het sociale profiel en de feed is de nieuwe dataset standaard niet zichtbaar. Accountverwijdering, export en bronverwijdering zijn opgenomen in de privacytests.
6. Als de echte import nog niet is getoetst, draait de beta met handmatig vinyl en werkt de eigen statistiekpagina met lege of nog niet gekoppelde streamingbronnen.
7. De gebruiker kan een privétrack toevoegen aan een bekend album en een privé-album opslaan met alleen artiest en titel. Een privétrack blijft bij een volgende sessie beschikbaar. Een aangevinkte privétrack zonder speelduur geeft precies één trackbeurt en geen geschatte minuten. Geen van beide toevoegingen verschijnt in de gedeelde catalogus.

## Besluiten na de beta

De betaalgrens en structurele prijs blijven afhankelijk van gebruik en de uitkomsten van de bron- en rechtenchecks. De volgorde voor bestandsimport is Spotify, gevolgd door Apple Music. Vrijgave van echte imports en automatische sync volgt de criteria hierboven. Een betaalde koppeling of gecombineerde providerfunctie vereist een afzonderlijk besluit over het toegestane gebruik.
