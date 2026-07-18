# Assistente lista della spesa IKEA (estensione Chrome)

[English](../../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [Deutsch](README.de.md) | [Français](README.fr.md) | [Nederlands](README.nl.md) | [Español](README.es.md) | **[Italiano]** | [Polski](README.pl.md)

Aggiungi articoli ai preferiti mentre navighi sui siti ufficiali IKEA in tutto il mondo, organizzali in categorie di stanze e somma automaticamente il costo — poi esporta in PDF o invia la lista via e-mail. **Non è richiesto alcun account IKEA né l'accesso.** La tua lista viene salvata localmente nel browser (`chrome.storage.local`), separata per mercato, ed è collegata solo a questo profilo Chrome.

> Questo è uno strumento di supporto non ufficiale, sviluppato in modo indipendente, e non è affiliato, sostenuto né collegato in alcun modo a Inter IKEA Systems B.V.

## Siti supportati

Funziona sui siti ufficiali IKEA in **oltre 64 paesi**, tramite la piattaforma globale condivisa e siti di mercati indipendenti:

- [ikea.com.tw](https://www.ikea.com.tw/zh) / [ikea.com.hk](https://www.ikea.com.hk/zh) / [ikea.co.id](https://www.ikea.co.id/) — Taiwan / Hong Kong / Indonesia (stesso sistema sottostante)
- **`www.ikea.com/{paese}/{lingua}/`** — La piattaforma globale condivisa di IKEA, che serve la maggior parte dei paesi supportati (Regno Unito, Germania, USA, Francia, Giappone, Australia, Canada e altri). Verificato dal vivo nel Regno Unito, in Germania e in Corea; gli altri mercati si presumono compatibili ma non confermati singolarmente.
- `ikea.pr`, `ikea.com.do`, `ikea.gr`, `ikea.is`, `ikea.bg`, `ikea.com.tr`, `ikea.com.cy` — siti di mercati indipendenti
- `planner.ikea.com.tw` / `planner.ikea.com.hk` — IKEA Planner (combinazioni di mobili personalizzate come BILLY o STORAGE ONE)
- `www.ikea.cn` — Cina continentale. Una terza piattaforma completamente separata (proprio sistema di componenti, proprio comportamento del pulsante preferiti) — il pulsante preferiti della pagina prodotto è supportato; l'aggiunta ai preferiti dalle schede nelle pagine di elenco/risultati di ricerca non è ancora stata verificata (vedi Limitazioni note).

I domini indipendenti di Grecia, Islanda, Bulgaria, Turchia, Cipro, Porto Rico e Repubblica Dominicana sono ora supportati. I siti delle isole spagnole richiedono ancora una verifica separata.

## Come aggiungere un articolo ai preferiti

**Usa semplicemente l'icona a cuore del sito stesso** — in alto a destra sulle schede prodotto, o accanto al pulsante "Aggiungi al carrello" su una pagina prodotto. Non viene aggiunto alcun nuovo pulsante alla pagina.

Come funziona: su alcuni siti (ad es. Taiwan/Hong Kong, Cina), cliccare sull'icona a cuore nativa senza aver effettuato l'accesso di solito reindirizza a una pagina di login. Questa estensione **intercetta** quel clic (prima che venga eseguito il gestore proprio del sito) e apre invece il proprio selettore di stanza — non è mai necessario effettuare l'accesso.

Sulle pagine prodotto (non sulle pagine di categoria/elenco) appare anche un pulsante flottante "Aggiungi alla lista della spesa" in basso a destra, come secondo punto di accesso più visibile, collegato specificamente alla lista di questa estensione.

- Elenco prodotti / categoria / risultati di ricerca: clicca sul cuore su una scheda
- Singola pagina prodotto: clicca sul cuore accanto a "Aggiungi al carrello", oppure sul pulsante flottante
- Articolo già nei preferiti: clicca di nuovo sul cuore per spostarlo in un'altra stanza o rimuoverlo

## Installazione (caricare l'estensione non pacchettizzata)

1. Vai su `chrome://extensions`
2. Attiva la "Modalità sviluppatore" (in alto a destra)
3. Clicca su "Carica estensione non pacchettizzata" e seleziona questa cartella `ikea-wishlist-extension`
4. Visita un sito IKEA supportato — apparirà una scheda verticale "Lista della spesa" sul bordo destro della pagina

**Dopo aver modificato il codice, ricarica l'estensione da `chrome://extensions` e aggiorna la pagina.**

## Funzionalità

| Funzionalità | Note |
|---|---|
| Nessun accesso richiesto | I clic sul pulsante preferiti nativo vengono intercettati prima che possa attivarsi il reindirizzamento al login proprio del sito |
| Organizzazione per stanza | 12 stanze integrate, prese direttamente dalle categorie IKEA "Acquista per stanza" (Camera da letto / Soggiorno / Cucina / Spazio esterno / Sala da pranzo / Ufficio / Bagno / Cameretta / Gaming / Lavanderia / Ingresso / Garage), completamente personalizzabili nelle impostazioni |
| Totali automatici | Subtotale per stanza e totale generale, aggiornati in tempo reale, con la precisione decimale mostrata dal sito ufficiale (nessun arrotondamento forzato) |
| Selezione ed eliminazione in blocco | Casella di controllo per ogni articolo, "Seleziona tutto" (limitato alla stanza attualmente filtrata), elimina gli elementi selezionati in un'unica azione |
| Esporta in PDF | Apre una pagina pronta per la stampa che puoi salvare come PDF, includendo un backup di testo incorporato |
| Invia la lista via e-mail | Apre la tua app di posta predefinita con la lista già precompilata |
| Liste separate per mercato | Gli articoli aggiunti sul sito di un mercato IKEA non si mescolano mai con la lista di un altro mercato |
| Pannello multilingue | Impostazioni → lingua del pannello: scegli tra 11 lingue (cinese tradizionale / cinese semplificato / inglese / giapponese / coreano / tedesco / francese / olandese / spagnolo / italiano / polacco), preselezionata in base al sito visitato — si applica all'interfaccia del pannello e al testo di esportazione PDF/e-mail |
| Metti in pausa l'estensione | Un interruttore nelle impostazioni ripristina il comportamento originale dell'icona a cuore del sito |
| Ripristina dal backup | Ogni PDF esportato include un blocco di backup in testo semplice che puoi reincollare se la tua lista viene eliminata accidentalmente |
| Supporto IKEA Planner | Un pulsante flottante "Aggiungi alla lista della spesa" appare sulle pagine di progettazione Planner, aprendo un modulo di inserimento manuale (Planner non espone dati affidabili su prezzo/prodotto) |
| A prova di duplicati | Gli articoli vengono confrontati tramite il codice articolo quando disponibile, così lo stesso prodotto aggiunto da pagine diverse non viene aggiunto due volte |

## Limitazioni note

- Solo Regno Unito, Germania e Corea sono stati verificati dal vivo sulla piattaforma globale (`www.ikea.com/{paese}/{lingua}/`); gli altri mercati su questa piattaforma si presumono compatibili ma non confermati.
- Su `www.ikea.cn` è attualmente supportato solo il pulsante preferiti della pagina prodotto. Le schede nelle pagine di elenco/risultati di ricerca non mostrano un'icona preferiti da disconnessi (potrebbe essere necessario l'accesso o il passaggio del mouse) — questo non è stato verificato.
- I progetti IKEA Planner non espongono un elenco affidabile di prezzi o componenti — solo il codice e il nome del progetto vengono acquisiti automaticamente; il prezzo va inserito manualmente.
- L'invio via e-mail utilizza un semplice link `mailto:` (apre la tua app di posta) — non c'è alcun servizio di terze parti né supporto per gli allegati.
- "Ripristina dal backup" riconosce solo il testo di backup del PDF esportato da questa stessa estensione.

Per note tecniche dettagliate, il ragionamento dietro i selettori e i risultati per mercato (solo in cinese tradizionale), vedi [DEVELOPMENT.md](../../DEVELOPMENT.md).

## Struttura del progetto

```
ikea-wishlist-extension/
├── manifest.json
├── icons/
├── background/
│   └── service-worker.js   Clic sull'icona della barra degli strumenti -> attiva/disattiva il pannello
└── content/
    ├── site-adapter.js     Selettori ed estrazione dati specifici per sito
    ├── i18n.js              Dizionari di traduzione zh-TW / zh-CN / en / ja / ko / de / fr / nl / es / it / pl
    ├── storage.js          Livello dati chrome.storage.local
    ├── panel.js             UI del pannello laterale (Shadow DOM)
    └── content-script.js    Monta il pannello, intercetta i clic sui preferiti
```
