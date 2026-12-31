# Luisterstatistieken voor Disgoose

Bevestigde productscope uit de grillingsessie. Werkbranch `feature/listening-statistics` vanaf `development`. Onderzoek bijgewerkt op 31 december 2026.

## Probleem en belofte

Wie vinyl draait en daarnaast streamt, ziet in een streamingoverzicht maar een deel van het luistergedrag. De omweg is om dezelfde plaat ook op Spotify af te spelen. Disgoose moet de fysieke luisterbeurt snel vastleggen en die samen met beschikbare streaminghistorie in één privéoverzicht laten zien. De eerste doelgroep draait regelmatig platen en gebruikt daarnaast een streamingdienst.

Een luisterbeurt is een herhaalbare gebeurtenis. Een rating is het oordeel van een gebruiker over een album. Iemand kan dezelfde plaat tien keer loggen en één beoordeling behouden. Spotify, Apple Music en stats.fm houden hun eigen registratie. Disgoose gebruikt voor de gecombineerde cijfers eigen luistergegevens en toegestane importbronnen.

## Productfasen

| Fase | Inhoud | Voorwaarde |
| --- | --- | --- |
| Besloten vinylbeta | Snel loggen, herstellen en verwijderen. Privéoverzicht met filter op periode en bron. Spotify-import testen met fictieve bestanden. | 5 tot 10 plaatluisteraars die ook streamen. |
| Eerste gecombineerde versie | Vinyl naast door de gebruiker aangeleverde Spotify-geschiedenis. Importpreview, herimport en dekking per bron. | Laat het beoogde gebruik van echte exports toetsen en valideer de importer met representatieve varianten voordat gebruikers echte bestanden uploaden. |
| Apple Music | Apple-export als tweede streamingbron. | Onderzoek daadwerkelijke bestandsvarianten, datumgranulariteit en gebruiksrechten. |
| Automatische sync per provider | Nieuwe luisterbeurten ophalen waar de datakwaliteit en voorwaarden het dragen. | Toestemming voor de use case, productietoegang, geteste dekking en een duidelijke afhandeling van gaten en ontkoppeling. |

De oorspronkelijke route waarbij een fysieke luisterbeurt als stream bij een aanbieder zou worden geregistreerd valt af. De geraadpleegde geschiedenis-API’s documenteren leesfuncties en geen registratie van een externe luisterbeurt. Geautomatiseerde playback om tellers te verhogen is bovendien in strijd met platformregels. [Spotify Recently Played](https://developer.spotify.com/business/documentation/web-api/reference/get-recently-played) · [Spotify over kunstmatige streams](https://artists.spotify.com/artificial-streaming) · [Apple Music History](https://developer.apple.com/documentation/applemusicapi/history) · [Apple Media Services-voorwaarden](https://www.apple.com/nl/legal/internet-services/itunes/nl/terms.html)

## Vinyl loggen

- Een album krijgt de aparte actie **Geluisterd**. De standaard is **heel album**, **nu**. Opslaan van een hele plaat vereist één korte bevestiging. Half en kwart tonen pas dan de keuzes voor LP, kant of tracks.
- De gebruiker kan een datum in het verleden kiezen en eigen sessies bekijken, corrigeren en verwijderen. Een correctie werkt door in de statistieken. De actie verandert geen rating, Want to listen-item of feedbericht.
- Een volledige sessie kan aan een album worden gekoppeld zonder een exacte editie. Toon nummers in trackstatistieken zodra de gebruiker een betrouwbare tracklijst heeft bevestigd.
- Bij een deel hangt de indeling af van wat fysiek is afgespeeld. Op een dubbel-LP kunnen LP 1 en LP 2 ieder een helft zijn en de vier kanten ieder een kwart. LP 1 van 38 minuten blijft een helft, ook als LP 2 maar 22 minuten duurt. Bij bekende edities laat de app zien welke nummers bij de gekozen drager of kant horen. Bij een afwijkende of onbekende editie mag de gebruiker de gespeelde nummers bevestigen. De app kan ook alleen de albumsessie vastleggen.
- Voor bevestigde nummers is de opgetelde catalogusduur een **schatting** van de vinylminuten. Bij een deel zonder betrouwbare track- of speelduur valt er geen precieze tijd toe te kennen. De sessie blijft zichtbaar in album- en artiestaantallen en er verschijnen geen verzonnen trackbeurten.
- Een herhaalde draai is een nieuwe sessie. Een technische retry van dezelfde registratie levert één sessie op.

## Statistieken en betekenis

Het privéoverzicht toont topartiesten, topalbums en topnummers. De standaardperiode is de afgelopen vier weken. Daarnaast zijn er de afgelopen week, zes maanden, een jaar en alle beschikbare historie. Per bron zijn de vroegste en laatste bekende datum zichtbaar, met een importdatum en een label voor bekende hiaten of beperkingen. De gebruiker kan alles bekijken of filteren op vinyl en elke beschikbare streamingbron.

| Maatstaf | Betekenis |
| --- | --- |
| Beluisterde minuten | Standaardrangschikking. Tel gemeten streamingduur en herkenbaar geschatte vinylminuten op waar de cataloguskoppeling betrouwbaar is. |
| Sessies | Aantal handmatig gelogde albumsessies, inclusief deelsessies of sessies zonder bekende luisterduur. |
| Trackbeurten | Aantal bevestigde nummers voor vinyl. Toon geïmporteerde streamingbeurten als een eigen noemer, inclusief eventuele korte luisterbeurten. Een vinylsessie wordt niet als één streamingbeurt geteld. |
| Tijd zonder catalogusmatch | Blijft in het gemeten brontotaal en is herkenbaar als nog niet gekoppeld. Die tijd komt pas in een gecombineerde artiest-, album- of trackrangschikking als de relevante match betrouwbaar is. |

Een Spotify-regel van 20 seconden voegt 20 seconden toe. Een bevestigde vinylkant met 18 minuten catalogusduur voegt 18 geschatte minuten toe. Een onbekende kant blijft een getelde albumsessie zonder verzonnen trackbeurten. Een bron met oudere historie mag geen indruk van volledige dekking geven. Gebruik in de app voor het totale overzicht daarom **alle beschikbare historie**.

Gebruik rollende perioden met de lokale kalender van de gebruiker en een vaste UTC-opslag van de gebeurtenistijd wanneer die bekend is. Behoud op dagniveau aangeleverde data op dagniveau. Maak in drill-down duidelijk welke bronnen en welke geschatte tijd een rang hebben beïnvloed.

## Spotify-import en mogelijke sync

- Start met **Extended Streaming History**. De gewone Spotify-data-export beschrijft het afgelopen jaar. De uitgebreide export geeft beschikbare accountgeschiedenis, tijdstip aan het einde van een gebeurtenis, afgespeelde milliseconden en waar aanwezig de track-URI. Toon het werkelijk aangetroffen bereik en noem een import pas volledig als de beschikbare brondata dat dragen. [Spotify-exportvelden](https://support.spotify.com/us/article/understanding-your-data/)
- Laat de gebruiker bestanden selecteren, controleer formaat en grenzen, toon een preview en importeer pas na bevestiging. De preview noemt periode, aantallen nieuwe, dubbele, ongeldige en ongekoppelde regels. Muziek en andere soorten content worden onderscheiden. Gebruik voor tests synthetische fixtures.
- Herimport van dezelfde geschiedenis en van overlappende exports is idempotent. Gebruik een betrouwbare bronidentiteit als die bestaat. Bij gebrek daaraan moet de importer stabiele combinaties en aantallen identieke regels vergelijken. Bewaar legitieme herhalingen. Voeg een vinylsessie en een Spotify-beurt met dezelfde titel rond hetzelfde moment niet automatisch samen. Historische dubbeltellingen blijven zichtbaar. Een latere functie kan de gebruiker ze zelf laten markeren.
- Vermijd een startbelofte van automatische of verliesvrije Spotify-sync. Recently Played geeft maximaal 50 items per antwoord, ondersteunt cursors en levert onder meer een afspeeltijdstip. Trackduur uit catalogusmetadata is geen bewijs van geluisterde tijd. De Top Items API levert door Spotify berekende affiniteit voor beperkte tijdsvensters, geen afspeelboekhouding voor alle Disgoose-ranglijsten. Ook stats.fm noemt gaten door de grenzen van recente streams en synchronisatie. [Recently Played](https://developer.spotify.com/business/documentation/web-api/reference/get-recently-played) · [Top Items](https://developer.spotify.com/personal/documentation/web-api/reference/get-users-top-artists-and-tracks) · [stats.fm over sync](https://support-new.stats.fm/hc/en-us/articles/59061710903705-Sync-keeping-your-stats-up-to-date)
- Een eventuele latere webkoppeling heeft een eigen brondekking, laatst gesynchroniseerd tijdstip en behandeling van hiaten. De staat van een koppeling is gescheiden van die van bestandsimports. Ontkoppelen, stoppen met ophalen en het verwijderen van brondata en afgeleiden volgen de toepasselijke voorwaarden. [Spotify Developer Terms](https://developer.spotify.com/terms)

## Apple Music als volgende bron

Apple bevestigt dat Apple Music-gebruiksgegevens opvraagbaar zijn. stats.fm documenteert import van de Apple Media Services-zip of een Daily Tracks-CSV. Behandel dagtotalen als dagtotalen en toets welke exportvarianten individuele gebeurtenissen, duur en identifiers bevatten. Doe dat vóór selectie van het importschema en vóór samenvoegen met eventuele sync. [Apple Support NL](https://support.apple.com/nl-nl/102208) · [stats.fm Apple Music-import](https://support-new.stats.fm/hc/en-us/articles/59098085631257-Apple-Music-Import-Guide)

MusicKit werkt op het web met ontwikkelaarstoegang en gebruikerstoestemming. Inloggen met Apple alleen geeft geen toegang tot Apple Music-historie. Recently Played Tracks ondersteunt paginering tot 30 tracks per antwoord. Exacte individuele speelduur, event-ID’s en onbeperkte historie zijn niet gedocumenteerd voor die route. Replay levert samenvattingen voor het meest recente in aanmerking komende jaar. Dat is onvoldoende voor exacte, willekeurige week-, halfjaar- en all-time-vensters. [MusicKit-authenticatie](https://developer.apple.com/documentation/applemusicapi/user-authentication-for-musickit) · [Recent afgespeelde tracks](https://developer.apple.com/documentation/applemusicapi/get-v1-me-recent-played-tracks) · [Replay](https://developer.apple.com/documentation/applemusicapi/get-the-user%27s-replay-data)

## Catalogus en technische inpassing

- De huidige albumcache gebruikt `albums.mb_release_group_id` als gedeelde albumidentiteit. Die releasegroep is bruikbaar voor albumtotalen. Welke kanten en tracks daadwerkelijk op vinyl zijn afgespeeld vereist een aparte editie en dragerindeling. Houd die optioneel per sessie. Historische sessies bewaren de bevestigde trackselectie en gebruikte duur, zodat een cataloguscorrectie geen stilzwijgende wijziging van oude cijfers wordt.
- Koppel op betrouwbare bronidentifiers en waar beschikbaar op gevalideerde MusicBrainz-identiteiten. ISRC kan een aanwijzing zijn en kan ambigu blijken. Alleen een overeenkomst op artiest en titel is onvoldoende bij remasters, liveversies, compilaties of gelijknamige nummers. Houd een bronrecord bij twijfel ongekoppeld. Voeg gecombineerde tijd pas toe op het niveau waarvoor de match betrouwbaar is.
- Gebruik afzonderlijke, aan de eigenaar gekoppelde registraties voor luistersessies met eventueel bevestigde nummers en voor geïmporteerde gebeurtenissen met bron en importreferentie. Maak tijd, nauwkeurigheid, bron en cataloguskoppeling expliciet in de gegevens. De statistieken blijven herberekenbaar als iemand een sessie wijzigt of brongegevens verwijdert.
- Huidige `ratings` en `getRatingInsights` meten beoordelingen. `rating_activity_events` is de sociale geschiedenis van beoordelingen. `want_to_listen` is een voornemenslijst. Geen van deze drie biedt aantoonbare luisterhistorie en ze worden niet terugwerkend omgezet.
- Gebruikers moeten hun eigen data kunnen inzien, exporteren en verwijderen. Sluit aan bij de bestaande account-export en accountverwijdering. Test server-side eigenaarschap en database-isolatie tussen twee gebruikers. Deel luistersessies en toplijsten standaard nergens in profiel of activiteitenfeed.
- Verwerk alleen de velden die nodig zijn voor herkenning, data, tijd, bron en duur. Bewaar geen IP-adres, useragent, onbehandeld archief of accountnaam uit een Spotify-export voor deze functie. Maak bestanden begrensd en verwerp beschadigde of misleidende archieven. Geef een gebruiker inzage in wat is opgeslagen en wat er bij verwijderen of ontkoppelen gebeurt. Muziekvoorkeuren kunnen persoonlijk zijn en rechtvaardigen geen secundaire profilering of advertentiegebruik. [AVG, artikelen 5, 6, 13, 17, 20, 25 en 32](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/)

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
2. Bij een dubbel-LP met ongelijke speelduur maakt het kiezen van één LP een halve sessie aan met de trackposities van die LP. Een bevestigde kwartselectie voegt alleen de gekozen tracks toe. Een onzekere editie levert zonder bevestiging een albumsessie op zonder trackbeurten.
3. Geschatte vinylminuten, gemeten streamingminuten, vinylsessies en trackbeurten zijn te onderscheiden. De vijf periodes en bronfilters sluiten aan op de opgeslagen gegevens. Een latere correctie of verwijdering past relevante ranglijsten aan.
4. Met fictieve Spotify-exportregels toont de importpreview de dekking, overlap en ontbrekende matches. Twee overlappende imports verdubbelen identieke gebeurtenissen niet. Ongekoppelde minuten blijven in het brontotaal. Een aparte vals-positieve test houdt twee legitieme herhaalde plays behouden.
5. Een gebruiker kan geen luistersessies of importgegevens van een ander zien of bewerken. Vanuit het sociale profiel en de feed is de nieuwe dataset standaard niet zichtbaar. Accountverwijdering, export en bronverwijdering zijn opgenomen in de privacytests.
6. Als de echte import nog niet is getoetst, draait de beta met handmatig vinyl en werkt de eigen statistiekpagina met lege of nog niet gekoppelde streamingbronnen.

## Besluiten na de beta

De betaalgrens, structurele prijs, Apple-exportvolgorde en automatische sync blijven afhankelijk van gebruik, datakwaliteit en de uitkomsten van de bron- en rechtenchecks. Een betaalde koppeling of gecombineerde providerfunctie heeft een eigen besluit, los van het succes van de vinylbeta.
