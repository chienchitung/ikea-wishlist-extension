# IKEA Boodschappenlijst Assistent (Chrome-extensie)

[English](../../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [Deutsch](README.de.md) | [Français](README.fr.md) | **[Nederlands]** | [Español](README.es.md) | [Italiano](README.it.md) | [Polski](README.pl.md)

Voeg artikelen toe aan uw favorieten terwijl u door de officiële IKEA-websites wereldwijd bladert, organiseer ze in ruimtecategorieën en tel de kosten automatisch op — exporteer daarna naar PDF of verstuur de lijst per e-mail. **Geen IKEA-account of inloggen vereist.** Uw lijst wordt lokaal in de browser opgeslagen (`chrome.storage.local`), per markt gescheiden, en is alleen aan dit Chrome-profiel gekoppeld.

> Dit is een niet-officiële, onafhankelijk ontwikkelde hulptool en staat op geen enkele manier in verbinding met, wordt niet onderschreven door en is niet gelieerd aan Inter IKEA Systems B.V.

## Ondersteunde sites

Werkt op officiële IKEA-websites in **meer dan 64 landen**, via het gedeelde wereldwijde platform en zelfstandige marktsites:

- [ikea.com.tw](https://www.ikea.com.tw/zh) / [ikea.com.hk](https://www.ikea.com.hk/zh) / [ikea.co.id](https://www.ikea.co.id/) — Taiwan / Hongkong / Indonesië (hetzelfde onderliggende systeem)
- **`www.ikea.com/{land}/{taal}/`** — Het gedeelde wereldwijde platform van IKEA, dat de meeste ondersteunde landen bedient (VK, Duitsland, VS, Frankrijk, Japan, Australië, Canada en meer). Live geverifieerd in het VK, Duitsland en Korea; andere markten worden als compatibel verondersteld maar niet afzonderlijk bevestigd.
- `ikea.pr`, `ikea.com.do`, `ikea.gr`, `ikea.is`, `ikea.bg`, `ikea.com.tr`, `ikea.com.cy` — zelfstandige marktsites
- `planner.ikea.com.tw` / `planner.ikea.com.hk` — IKEA Planner (aangepaste meubelcombinaties zoals BILLY of STORAGE ONE)
- `www.ikea.cn` — Vasteland-China. Een derde, volledig apart platform (eigen componentsysteem, eigen gedrag van de favorietenknop) — de favorietenknop op de productpagina wordt ondersteund; favorieten toevoegen via kaarten op lijst-/zoekresultatenpagina's is nog niet geverifieerd (zie Bekende beperkingen).

De afzonderlijke domeinen voor Griekenland, IJsland, Bulgarije, Turkije, Cyprus, Puerto Rico en de Dominicaanse Republiek worden nu ondersteund. De Spaanse eilandsites moeten nog afzonderlijk worden gecontroleerd.

## Hoe voegt u een artikel toe aan favorieten

**Gebruik gewoon het hartpictogram van de site zelf** — rechtsboven op productkaarten, of naast de knop "In winkelwagen" op een productpagina. Er wordt geen nieuwe knop aan de pagina toegevoegd.

Achtergrond: op sommige sites (bijv. Taiwan/Hongkong, China) leidt het klikken op het originele hartpictogram zonder ingelogd te zijn normaal gesproken naar een inlogpagina. Deze extensie **onderschept** die klik (voordat de eigen handler van de site wordt uitgevoerd) en opent in plaats daarvan haar eigen ruimtekiezer — er is nooit een login nodig.

Op productpagina's (niet categorie-/lijstpagina's) verschijnt ook een zwevende knop "Toevoegen aan boodschappenlijst" rechtsonder, als tweede, duidelijker zichtbaar toegangspunt dat specifiek is gekoppeld aan de lijst van deze extensie.

- Productlijst / categorie / zoekresultaten: klik op het hart op een kaart
- Individuele productpagina: klik op het hart naast "In winkelwagen", of op de zwevende knop
- Reeds favoriet artikel: klik nogmaals op het hart om het naar een andere ruimte te verplaatsen of te verwijderen

## Installatie (uitgepakte extensie laden)

1. Ga naar `chrome://extensions`
2. Zet "Ontwikkelaarsmodus" aan (rechtsboven)
3. Klik op "Uitgepakte extensie laden" en selecteer deze map `ikea-wishlist-extension`
4. Bezoek een ondersteunde IKEA-site — er verschijnt een verticaal tabblad "Boodschappenlijst" aan de rechterkant van de pagina

**Herlaad de extensie na het bewerken van de code via `chrome://extensions` en vernieuw de pagina.**

## Functies

| Functie | Opmerkingen |
|---|---|
| Geen login vereist | Klikken op de originele favorietenknop worden onderschept voordat de eigen inlogomleiding van de site kan worden geactiveerd |
| Indeling per ruimte | 12 ingebouwde ruimtes, rechtstreeks overgenomen van IKEA's eigen "Shop op ruimte"-categorieën (Slaapkamer / Woonkamer / Keuken / Buitenruimte / Eetkamer / Kantoor / Badkamer / Kinderkamer / Gamekamer / Wasruimte / Hal / Garage), volledig aanpasbaar in de instellingen |
| Automatische totalen | Subtotaal per ruimte en eindtotaal, live bijgewerkt, met de decimale precisie die de officiële site toont (geen geforceerde afronding) |
| Selecteren & verwijderen in bulk | Selectievakje per artikel, "Alles selecteren" (beperkt tot de momenteel gefilterde ruimte), geselecteerde items in één actie verwijderen |
| Exporteren naar PDF | Opent een afdrukklare pagina die u als PDF kunt opslaan, inclusief een ingesloten tekstback-up |
| Lijst per e-mail versturen | Opent uw standaard e-mailapp met de vooraf ingevulde lijst |
| Lijsten per markt gescheiden | Artikelen die op de site van de ene IKEA-markt zijn toegevoegd, worden nooit vermengd met de lijst van een andere markt |
| Meertalig paneel | Instellingen → paneeltaal: kies uit 11 talen (Traditioneel Chinees / Vereenvoudigd Chinees / Engels / Japans / Koreaans / Duits / Frans / Nederlands / Spaans / Italiaans / Pools), vooraf geselecteerd op basis van de site die u bezoekt — van toepassing op de paneelinterface en de PDF-/e-mailexporttekst |
| Extensie pauzeren | Eén schakelaar in de instellingen herstelt het oorspronkelijke gedrag van het hartpictogram van de site |
| Herstellen vanuit back-up | Elke geëxporteerde PDF bevat een platte-tekst back-upblok dat u kunt terugplakken als uw lijst per ongeluk wordt gewist |
| Ondersteuning voor IKEA Planner | Een zwevende knop "Toevoegen aan boodschappenlijst" verschijnt op Planner-ontwerppagina's en opent een handmatig invoerformulier (Planner biedt geen betrouwbare prijs-/productgegevens) |
| Duplicaatveilig | Artikelen worden, indien beschikbaar, vergeleken op artikelnummer, zodat hetzelfde product dat vanaf verschillende pagina's wordt toegevoegd niet dubbel wordt toegevoegd |

## Bekende beperkingen

- Alleen het VK, Duitsland en Korea zijn live geverifieerd op het wereldwijde platform (`www.ikea.com/{land}/{taal}/`); de overige markten op dit platform worden als compatibel verondersteld maar zijn niet bevestigd.
- Op `www.ikea.cn` wordt momenteel alleen de favorietenknop op de productpagina ondersteund. Kaarten op lijst-/zoekresultatenpagina's tonen geen favorietenpictogram wanneer u bent uitgelogd (mogelijk is inloggen of hoveren vereist) — dit is niet geverifieerd.
- IKEA Planner-ontwerpen bieden geen betrouwbare prijs- of onderdelenlijst — alleen de ontwerpcode en naam worden automatisch vastgelegd; u voert de prijs zelf in.
- Het verzenden van e-mail gebruikt een eenvoudige `mailto:`-link (opent uw eigen e-mailapp) — er is geen ondersteuning voor diensten van derden of bijlagen.
- "Herstellen vanuit back-up" herkent alleen de eigen geëxporteerde PDF-back-uptekst van deze extensie.

Voor gedetailleerde technische notities, de redenering achter de selectors en bevindingen per markt (alleen in Traditioneel Chinees), zie [DEVELOPMENT.md](../../DEVELOPMENT.md).

## Projectstructuur

```
ikea-wishlist-extension/
├── manifest.json
├── icons/
├── background/
│   └── service-worker.js   Klik op werkbalkpictogram -> paneel wisselen
└── content/
    ├── site-adapter.js     Site-specifieke selectors en gegevensextractie
    ├── i18n.js              zh-TW / zh-CN / en / ja / ko / de / fr / nl / es / it / pl vertaalwoordenboeken
    ├── storage.js          chrome.storage.local gegevenslaag
    ├── panel.js             Zijpaneel-UI (Shadow DOM)
    └── content-script.js    Monteert het paneel, onderschept favorietenklikken
```
