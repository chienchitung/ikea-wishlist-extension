# IKEA Einkaufslisten-Assistent (Chrome-Erweiterung)

[English](../../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | **[Deutsch]** | [Français](README.fr.md) | [Nederlands](README.nl.md) | [Español](README.es.md) | [Italiano](README.it.md) | [Polski](README.pl.md)

Markieren Sie Artikel beim Stöbern auf IKEAs offiziellen Websites weltweit als Favoriten, ordnen Sie sie Raumkategorien zu und lassen Sie die Kosten automatisch summieren — exportieren Sie die Liste anschließend als PDF oder senden Sie sie per E-Mail. **Kein IKEA-Konto oder Login erforderlich.** Ihre Liste wird lokal im Browser gespeichert (`chrome.storage.local`), nach Markt getrennt, und ist nur an dieses Chrome-Profil gebunden.

> Dies ist ein inoffizielles, unabhängig entwickeltes Hilfstool und steht in keiner Verbindung zu, wird nicht unterstützt von und ist nicht verbunden mit Inter IKEA Systems B.V.

## Unterstützte Websites

Funktioniert auf offiziellen IKEA-Websites in **über 64 Ländern** – über IKEAs gemeinsame globale Plattform und eigenständige Marktseiten:

- [ikea.com.tw](https://www.ikea.com.tw/zh) / [ikea.com.hk](https://www.ikea.com.hk/zh) / [ikea.co.id](https://www.ikea.co.id/) — Taiwan / Hongkong / Indonesien (gleiches zugrunde liegendes System)
- **`www.ikea.com/{Land}/{Sprache}/`** — IKEAs gemeinsame globale Plattform, die die meisten unterstützten Länder bedient (UK, Deutschland, USA, Frankreich, Japan, Australien, Kanada und mehr). Live getestet in UK, Deutschland und Korea; andere Märkte werden als kompatibel angenommen, aber nicht einzeln bestätigt.
- `ikea.pr`, `ikea.com.do`, `ikea.gr`, `ikea.is`, `ikea.bg`, `ikea.com.tr`, `ikea.com.cy` — eigenständige Marktseiten
- `planner.ikea.com.tw` / `planner.ikea.com.hk` — IKEA Planner (individuelle Möbelkombinationen wie BILLY oder STORAGE ONE)
- `www.ikea.cn` — Festlandchina. Eine dritte, völlig eigenständige Plattform (eigenes Komponentensystem, eigenes Favoriten-Button-Verhalten) — die Favoriten-Schaltfläche auf der Produktseite wird unterstützt; das Favorisieren über Karten auf Listen-/Suchergebnisseiten wurde noch nicht verifiziert (siehe Bekannte Einschränkungen).

Die eigenständigen Domains für Griechenland, Island, Bulgarien, die Türkei, Zypern, Puerto Rico und die Dominikanische Republik werden jetzt unterstützt. Spaniens Inselseiten müssen noch separat geprüft werden.

## Wie man einen Artikel favorisiert

**Verwenden Sie einfach das Herz-Symbol der Website selbst** — oben rechts auf Produktkarten oder neben der Schaltfläche „In den Warenkorb" auf einer Produktseite. Es wird keine neue Schaltfläche zur Seite hinzugefügt.

Hintergrund: Auf einigen Websites (z. B. Taiwan/Hongkong, China) führt ein Klick auf das native Herz-Symbol ohne Anmeldung normalerweise zu einer Weiterleitung auf eine Anmeldeseite. Diese Erweiterung **fängt** diesen Klick ab (bevor der eigene Handler der Website ausgeführt wird) und öffnet stattdessen ihre eigene Raumauswahl — niemals eine Anmeldung erforderlich.

Auf Produktseiten (nicht Kategorie-/Listenseiten) erscheint zusätzlich unten rechts eine schwebende Schaltfläche „Zur Einkaufsliste hinzufügen" als zweiter, deutlicher sichtbarer Einstiegspunkt, der speziell mit der Liste dieser Erweiterung verbunden ist.

- Produktliste / Kategorie / Suchergebnisse: Klicken Sie auf das Herz auf einer Karte
- Einzelne Produktseite: Klicken Sie auf das Herz neben „In den Warenkorb" oder die schwebende Schaltfläche
- Bereits favorisierter Artikel: Klicken Sie erneut auf das Herz, um ihn in einen anderen Raum zu verschieben oder zu entfernen

## Installation (als entpackte Erweiterung laden)

1. Rufen Sie `chrome://extensions` auf
2. Aktivieren Sie oben rechts den „Entwicklermodus"
3. Klicken Sie auf „Entpackte Erweiterung laden" und wählen Sie diesen Ordner `ikea-wishlist-extension`
4. Besuchen Sie eine unterstützte IKEA-Website — am rechten Bildschirmrand erscheint ein vertikaler Reiter „Einkaufsliste"

**Nach Änderungen am Code die Erweiterung unter `chrome://extensions` neu laden und die Seite aktualisieren.**

## Funktionen

| Funktion | Hinweise |
|---|---|
| Kein Login erforderlich | Klicks auf die native Favoriten-Schaltfläche werden abgefangen, bevor die eigene Anmeldeweiterleitung der Website ausgelöst werden kann |
| Raumbasierte Organisation | 12 integrierte Räume, direkt aus IKEAs eigenen „Nach Raum einkaufen"-Kategorien übernommen (Schlafzimmer / Wohnzimmer / Küche / Außenbereich / Esszimmer / Büro / Badezimmer / Kinderzimmer / Gaming-Zimmer / Waschküche / Flur / Garage), in den Einstellungen vollständig anpassbar |
| Automatische Summen | Zwischensumme pro Raum und Gesamtsumme, live aktualisiert, mit der Dezimalgenauigkeit, die die offizielle Website anzeigt (keine erzwungene Rundung) |
| Massenauswahl & Löschen | Kontrollkästchen pro Artikel, „Alle auswählen" (begrenzt auf den aktuell gefilterten Raum), ausgewählte Artikel in einem Vorgang löschen |
| PDF-Export | Öffnet eine druckfertige Seite, die Sie als PDF speichern können, inklusive eingebettetem Text-Backup |
| Liste per E-Mail senden | Öffnet Ihre Standard-Mail-App mit vorausgefüllter Liste |
| Marktspezifische Listen | Artikel, die auf der Website eines IKEA-Marktes hinzugefügt wurden, vermischen sich nie mit der Liste eines anderen Marktes |
| Mehrsprachiges Panel | Einstellungen → Panel-Sprache: Wählen Sie aus 11 Sprachen (Traditionelles Chinesisch / Vereinfachtes Chinesisch / Englisch / Japanisch / Koreanisch / Deutsch / Französisch / Niederländisch / Spanisch / Italienisch / Polnisch), vorausgewählt passend zur besuchten Website — gilt für die Panel-Oberfläche und den PDF-/E-Mail-Exporttext |
| Erweiterung pausieren | Ein Schalter in den Einstellungen stellt das ursprüngliche Verhalten des Herz-Symbols der Website wieder her |
| Aus Backup wiederherstellen | Jedes exportierte PDF enthält einen Klartext-Backup-Block, den Sie wieder einfügen können, falls Ihre Liste versehentlich gelöscht wird |
| IKEA Planner-Unterstützung | Auf Planner-Designseiten erscheint eine schwebende Schaltfläche „Zur Einkaufsliste hinzufügen", die ein manuelles Eingabeformular öffnet (Planner stellt keine zuverlässigen Preis-/Produktdaten bereit) |
| Duplikatsicher | Artikel werden, wenn verfügbar, anhand der Artikelnummer abgeglichen, sodass dasselbe Produkt beim Hinzufügen von verschiedenen Seiten nicht doppelt erscheint |

## Bekannte Einschränkungen

- Nur UK, Deutschland und Korea wurden auf der globalen Plattform (`www.ikea.com/{Land}/{Sprache}/`) live getestet; die anderen Märkte auf dieser Plattform werden als kompatibel angenommen, sind aber nicht bestätigt.
- Auf `www.ikea.cn` wird derzeit nur die Favoriten-Schaltfläche auf der Produktseite unterstützt. Karten auf Listen-/Suchergebnisseiten zeigen im abgemeldeten Zustand kein Favoriten-Symbol (möglicherweise ist eine Anmeldung oder ein Hover erforderlich) — dies wurde nicht verifiziert.
- IKEA-Planner-Designs stellen keine zuverlässige Preis- oder Teileliste bereit — nur der Designcode und der Name werden automatisch erfasst; den Preis geben Sie selbst ein.
- Der E-Mail-Versand nutzt einen einfachen `mailto:`-Link (öffnet Ihre eigene Mail-App) — es gibt keinen Drittanbieterdienst oder Anhang-Support.
- „Aus Backup wiederherstellen" erkennt nur den eigenen exportierten PDF-Backup-Text dieser Erweiterung.

Detaillierte technische Notizen, Selektor-Begründungen und marktspezifische Erkenntnisse (nur auf Traditionellem Chinesisch) finden Sie in [DEVELOPMENT.md](../../DEVELOPMENT.md).

## Projektstruktur

```
ikea-wishlist-extension/
├── manifest.json
├── icons/
├── background/
│   └── service-worker.js   Klick auf Symbolleisten-Symbol -> Panel umschalten
└── content/
    ├── site-adapter.js     Seitenspezifische Selektoren und Datenextraktion
    ├── i18n.js              zh-TW / zh-CN / en / ja / ko / de / fr / nl / es / it / pl Übersetzungswörterbücher
    ├── storage.js          chrome.storage.local Datenschicht
    ├── panel.js             Seitenpanel-UI (Shadow DOM)
    └── content-script.js    Bindet das Panel ein, fängt Favoriten-Klicks ab
```
