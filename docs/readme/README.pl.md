# Asystent listy zakupów IKEA (rozszerzenie Chrome)

[English](../../README.md) | [繁體中文](README.zh-TW.md) | [简体中文](README.zh-CN.md) | [日本語](README.ja.md) | [한국어](README.ko.md) | [Deutsch](README.de.md) | [Français](README.fr.md) | [Nederlands](README.nl.md) | [Español](README.es.md) | [Italiano](README.it.md) | **[Polski]**

Dodawaj produkty do ulubionych podczas przeglądania oficjalnych stron IKEA na całym świecie, organizuj je w kategorie pomieszczeń i automatycznie sumuj koszty — a następnie eksportuj do PDF lub wyślij listę e-mailem. **Nie jest wymagane konto IKEA ani logowanie.** Twoja lista jest przechowywana lokalnie w przeglądarce (`chrome.storage.local`), oddzielnie dla każdego rynku, i powiązana wyłącznie z tym profilem Chrome.

> To nieoficjalne, niezależnie stworzone narzędzie pomocnicze, niepowiązane z Inter IKEA Systems B.V., nieautoryzowane ani niewspierane przez tę firmę w żaden sposób.

## Obsługiwane strony

Działa na oficjalnych stronach IKEA w **ponad 64 krajach**, za pośrednictwem wspólnej platformy globalnej i niezależnych stron rynkowych:

- [ikea.com.tw](https://www.ikea.com.tw/zh) / [ikea.com.hk](https://www.ikea.com.hk/zh) / [ikea.co.id](https://www.ikea.co.id/) — Tajwan / Hongkong / Indonezja (ten sam system bazowy)
- **`www.ikea.com/{kraj}/{język}/`** — Wspólna globalna platforma IKEA, obsługująca większość wspieranych krajów (Wielka Brytania, Niemcy, USA, Francja, Japonia, Australia, Kanada i inne). Zweryfikowana na żywo w Wielkiej Brytanii, Niemczech i Korei; pozostałe rynki uznaje się za zgodne, ale nie zostały potwierdzone indywidualnie.
- `ikea.pr`, `ikea.com.do`, `ikea.gr`, `ikea.is`, `ikea.bg`, `ikea.com.tr`, `ikea.com.cy` — niezależne strony rynkowe
- `planner.ikea.com.tw` / `planner.ikea.com.hk` — IKEA Planner (niestandardowe zestawienia mebli, np. BILLY lub STORAGE ONE)
- `www.ikea.cn` — Chiny kontynentalne. Trzecia, całkowicie odrębna platforma (własny system komponentów, własne zachowanie przycisku ulubionych) — przycisk ulubionych na stronie produktu jest obsługiwany; dodawanie do ulubionych z poziomu kart na stronach listy/wyników wyszukiwania nie zostało jeszcze zweryfikowane (zob. Znane ograniczenia).

Niezależne domeny Grecji, Islandii, Bułgarii, Turcji, Cypru, Portoryko i Dominikany są już obsługiwane. Strony hiszpańskich wysp nadal wymagają osobnej weryfikacji.

## Jak dodać produkt do ulubionych

**Po prostu użyj natywnej ikony serca strony** — w prawym górnym rogu kart produktów lub obok przycisku „Dodaj do koszyka” na stronie produktu. Do strony nie jest dodawany żaden nowy przycisk.

Jak to działa: na niektórych stronach (np. Tajwan/Hongkong, Chiny) kliknięcie natywnej ikony serca bez zalogowania zwykle przekierowuje do strony logowania. To rozszerzenie **przechwytuje** to kliknięcie (zanim uruchomi się własna obsługa strony) i zamiast tego otwiera własny selektor pomieszczenia — logowanie nigdy nie jest wymagane.

Na stronach produktów (nie na stronach kategorii/list) pojawia się również pływający przycisk „Dodaj do listy zakupów” w prawym dolnym rogu, jako drugi, bardziej widoczny punkt wejścia powiązany bezpośrednio z listą tego rozszerzenia.

- Lista produktów / kategoria / wyniki wyszukiwania: kliknij serce na karcie
- Pojedyncza strona produktu: kliknij serce obok „Dodaj do koszyka” lub pływający przycisk
- Produkt już w ulubionych: kliknij serce ponownie, aby przenieść go do innego pomieszczenia lub usunąć

## Instalacja (wczytanie rozpakowanego rozszerzenia)

1. Przejdź do `chrome://extensions`
2. Włącz „Tryb dewelopera” (w prawym górnym rogu)
3. Kliknij „Wczytaj rozpakowane” i wybierz ten folder `ikea-wishlist-extension`
4. Odwiedź dowolną obsługiwaną stronę IKEA — po prawej stronie strony pojawi się pionowa zakładka „Lista zakupów”

**Po edycji kodu ponownie wczytaj rozszerzenie w `chrome://extensions` i odśwież stronę.**

## Funkcje

| Funkcja | Uwagi |
|---|---|
| Bez logowania | Kliknięcia natywnego przycisku ulubionych są przechwytywane, zanim zdąży się uruchomić własne przekierowanie logowania strony |
| Organizacja według pomieszczeń | 12 wbudowanych pomieszczeń, zaczerpniętych bezpośrednio z własnych kategorii IKEA „Kupuj według pomieszczenia” (Sypialnia / Salon / Kuchnia / Przestrzeń zewnętrzna / Jadalnia / Biuro / Łazienka / Pokój dziecięcy / Pokój gracza / Pralnia / Przedpokój / Garaż), w pełni konfigurowalnych w ustawieniach |
| Automatyczne sumy | Suma częściowa dla każdego pomieszczenia i suma całkowita, aktualizowane na żywo, z dokładnością dziesiętną wyświetlaną przez oficjalną stronę (bez wymuszonego zaokrąglania) |
| Zaznaczanie i usuwanie zbiorcze | Pole wyboru przy każdym produkcie, „Zaznacz wszystko” (ograniczone do aktualnie filtrowanego pomieszczenia), usuwanie zaznaczonych elementów jednym działaniem |
| Eksport do PDF | Otwiera stronę gotową do druku, którą można zapisać jako PDF, wraz z osadzoną kopią zapasową w formie tekstu |
| Wysyłanie listy e-mailem | Otwiera domyślną aplikację pocztową z wypełnioną już listą |
| Listy oddzielne dla każdego rynku | Produkty dodane na stronie jednego rynku IKEA nigdy nie mieszają się z listą innego rynku |
| Wielojęzyczny panel | Ustawienia → język panelu: wybierz spośród 11 języków (chiński tradycyjny / chiński uproszczony / angielski / japoński / koreański / niemiecki / francuski / niderlandzki / hiszpański / włoski / polski), domyślnie wybrany zgodnie z odwiedzaną stroną — dotyczy interfejsu panelu oraz tekstu eksportu PDF/e-mail |
| Wstrzymanie rozszerzenia | Jeden przełącznik w ustawieniach przywraca oryginalne działanie ikony serca na stronie |
| Przywracanie z kopii zapasowej | Każdy wyeksportowany PDF zawiera blok kopii zapasowej w postaci zwykłego tekstu, który można wkleić z powrotem, jeśli lista zostanie przypadkowo usunięta |
| Obsługa IKEA Planner | Na stronach projektów Planner pojawia się pływający przycisk „Dodaj do listy zakupów”, otwierający formularz ręcznego wprowadzania danych (Planner nie udostępnia wiarygodnych danych o cenie/produkcie) |
| Odporność na duplikaty | Produkty są porównywane według numeru artykułu, jeśli jest dostępny, dzięki czemu ten sam produkt dodany z różnych stron nie zostanie dodany dwukrotnie |

## Znane ograniczenia

- Tylko Wielka Brytania, Niemcy i Korea zostały zweryfikowane na żywo na globalnej platformie (`www.ikea.com/{kraj}/{język}/`); pozostałe rynki na tej platformie uznaje się za zgodne, ale niepotwierdzone.
- Na `www.ikea.cn` obsługiwany jest obecnie tylko przycisk ulubionych na stronie produktu. Karty na stronach listy/wyników wyszukiwania nie pokazują ikony ulubionych po wylogowaniu (może być wymagane zalogowanie się lub najechanie kursorem) — nie zostało to zweryfikowane.
- Projekty IKEA Planner nie udostępniają wiarygodnej listy cen ani części — automatycznie pobierany jest tylko kod i nazwa projektu; cenę należy wprowadzić samodzielnie.
- Wysyłanie e-maili korzysta z prostego linku `mailto:` (otwiera własną aplikację pocztową) — nie ma obsługi usług zewnętrznych ani załączników.
- „Przywracanie z kopii zapasowej” rozpoznaje wyłącznie tekst kopii zapasowej PDF wyeksportowany przez to rozszerzenie.

Szczegółowe notatki techniczne, uzasadnienie doboru selektorów oraz ustalenia dotyczące poszczególnych rynków (tylko w tradycyjnym chińskim) znajdują się w [DEVELOPMENT.md](../../DEVELOPMENT.md).

## Struktura projektu

```
ikea-wishlist-extension/
├── manifest.json
├── icons/
├── background/
│   └── service-worker.js   Kliknięcie ikony na pasku narzędzi -> przełącza panel
└── content/
    ├── site-adapter.js     Selektory i ekstrakcja danych dla poszczególnych stron
    ├── i18n.js              Słowniki tłumaczeń zh-TW / zh-CN / en / ja / ko / de / fr / nl / es / it / pl
    ├── storage.js          Warstwa danych chrome.storage.local
    ├── panel.js             Interfejs panelu bocznego (Shadow DOM)
    └── content-script.js    Montuje panel, przechwytuje kliknięcia ulubionych
```
