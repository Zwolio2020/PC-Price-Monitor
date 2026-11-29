# PC Price Monitor

Zbieranie polskich cen dla widżetów MY PC i PC MARKET, bez płatnego API. Pakiet przygotowany 29.11.2026. Obsługuje rzeczywiste pliki MyPC-v8.kwgt i PCMarket-v8.kwgt przez osobne pliki JSON. Importowalne wersje ONLINE są dostarczane oddzielnie.

## Co zostało uruchomione

W chmurze dostępnych jest 8/8 części MY PC, suma zestawu i osiem indeksów PC MARKET. Zgodnie ze zgodą użytkownika z 29.11.2026 chłodzenie korzysta wyłącznie z jednej oferty FoxKomputer; jest oznaczone jako cena jednego sklepu, a nie średnia wielu sprzedawców. Po wyłączeniu Hard-PC aktywna konfiguracja obejmuje 52 adresy dla 39 modeli. Źródła, błędy oraz wybrane oferty są w `public/source-status.json`. Dostępność danych może się zmieniać; nie ukrywamy błędów źródeł.

Bezpośrednie źródła: Morele, Komputronik, FoxKomputer i CTI Store; Komputronik blokuje odczyt z serwera GitHuba, więc jego oferty są wówczas brane z CenyPC. Porównywarka dostarcza oferty wielu sklepów, w tym x-kom; pochodzenie pośrednie jest jawnie oznaczone `via: CenyPC`. Nie obchodzimy blokad. KR System potwierdza specyfikację zestawu 81267; ceny gotowego zestawu nie dodajemy do sumy części. Ceneo i Skąpiec nie są podłączone: nie mamy działającego dostępu partnerskiego i nie udajemy takiej integracji.

Hard-PC nie jest aktywnym źródłem chłodzenia.

## Metoda i historia

Cena modelu to średnia arytmetyczna najniższych ofert w grupach sklepów. Jedna oferta lub grupa nie dostaje dodatkowej wagi dlatego, że występuje bezpośrednio i w porównywarce. Łączymy Media Expert/Avans/Electro, x-kom/al.to/Neonet, EURO/OleOle oraz Alsen/Kakto. Wymagamy co najmniej trzech grup, dla zasilacza dwóch, a dla chłodzenia wyłącznie jednej zweryfikowanej oferty FoxKomputer. Wyjątek chłodzenia jest jawny w polach pokrycia i etykiecie podstawy ceny; suma również go wskazuje. Bez dostawy, kuponów, rat, ofert używanych, Amazon i Allegro.

Indeksy opierają się na stałych 31 modelach: po cztery na kategorię, poza DDR5, gdzie są trzy. Wagi modeli są równe. Indeks 100 to początek tej historii; nie jest średnią ceną dowolnego produktu w Polsce. Jest to przekrój wielu sklepów, nie komplet całego rynku.

Nowa metoda średniej ma nową historię `state.json`. Nie mieszamy jej ze starszą historią median v3/v4 ani z danymi demonstracyjnymi. Przy zwykłej aktualizacji kodu zachowaj własny `state.json` i odpowiadającą mu konfigurację. Zmiana koszyka lub metody jest wykrywana podpisem i wymaga świadomego rozpoczęcia nowej historii.

Korekta z 29.11.2026: nazwy grup sklepów są dopasowywane w całości. FoxKomputer nie jest x-komem. Wykonana migracja `node migrate.mjs --group-fix-v2` zachowała surowe odczyty i zarchiwizowała stare obliczenia poza aktywną historią. Kolejna jawna migracja `node migrate.mjs --single-cooler`, wykonywana przez harmonogram, dopuszcza wyłącznie zatwierdzoną zmianę źródła chłodzenia i zachowuje historie pozostałych części oraz indeksów. Odmawia akceptowania innych zmian koszyka.

Zakresy: 1H, 1D, 7D, 1M=30 dni, 6M=180 dni do ostatniego rzeczywistego pomiaru. Brak bazy oznacza `brak historii`. Zmiana zestawu grup sklepów między bazą a końcem również ukrywa procent jako nieporównywalny. Zielony to spadek, czerwony wzrost, szary brak porównywalnej historii lub zero.

`public/data.json` zawiera ceny, procenty, daty, wskaźniki braków oraz maksymalnie 60 rzeczywistych punktów na serię i okres. Redukcja punktów zachowuje końce i minimum/maksimum, bez interpolowania nowych pomiarów. Pliki PNG są w `public/chart/<seria>/<okres>.png`. Linie nie łączą luk ponad 30 minut w 1H i 26 godzin w dłuższych okresach ani punktów o różnych grupach ofert. Oryginalne, nieredukowane pomiary są w `state.json` i są przechowywane przez 190 dni.

Ponowny odczyt tej samej dobowej obserwacji porównywarki nie tworzy nowego punktu. Udany nowy odczyt strony sklepu może utworzyć pomiar o tej samej cenie — cena nie musi się zmieniać, żeby źródło działało. Częstość punktów zależy od rzeczywistych odczytów; nie obiecujemy 15 punktów w godzinę ze źródła dobowego.

## Uruchomienie lokalne

Wymagany Node.js 22 lub nowszy, sprawdzono Node.js 24. Brak dodatkowych bibliotek do instalowania.

```sh
npm test
node collect.mjs
```

Program wykonuje jeden przebieg, zapisuje historię i kończy pracę. To nie jest serwer HTTP. Samo posiadanie paczki nie uruchamia monitorowania w tle.

## Uruchomienie w GitHub Actions

Plik .github/workflows/prices.yml wykonuje zbieranie na standardowym runnerze ubuntu-latest po workflow_dispatch. Uruchamia go automatycznie cron-job.org co 15 minut (minuty 11, 26, 41, 56, Europe/Warsaw). Wbudowany schedule GitHuba usunięto po braku samoczynnych przebiegów i potwierdzeniu działającego zewnętrznego harmonogramu. Pozostawiono ręczny przycisk Run workflow do diagnostyki.

Repozytorium ma zawierać kod, konfigurację modeli, `state.json`, `public/` i testy wraz z małymi plikami `tests/fixtures`. Nie dodawaj `.env`, tokenów, haseł ani innych swoich plików. Wariant publiczny ujawnia listę modeli komputera, kod i zebrane publiczne ceny. Nie ingeruje w repozytorium Provincjusza.

Standardowe runnery w repozytorium publicznym są bezpłatne według [dokumentacji GitHuba](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Nie używamy większych runnerów, płatnych dodatków ani przechowywania płatnych artefaktów. [Harmonogram GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) może się opóźniać, pomijać uruchomienia i wyłącza się po 60 dniach bez aktywności repozytorium. Nie jest gwarancją pracy co 15 minut.

W programie bezpośrednie strony sklepów mają odstęp 15 minut, CenyPC zwykle 24 godziny, a starzejące się dane wywołują wcześniejszy odczyt. Zwykły błąd ponawiamy po godzinie, HTTP 403/429 po sześciu godzinach. Dane porównywarki starsze niż 36 godzin i bezpośrednie starsze niż dwie godziny wypadają z obliczeń. Cały przebieg ma budżet siedmiu minut; niewykonane adresy zostaną podjęte przy kolejnym uruchomieniu.

Gdy repozytorium będzie publiczne, przykładowy adres bazowy danych to:

```text
https://raw.githubusercontent.com/NAZWA_KONTA/NAZWA_REPOZYTORIUM/main/public
```

To szablon adresu. Uruchomione repozytorium to [Zwolio2020/PC-Price-Monitor](https://github.com/Zwolio2020/PC-Price-Monitor), a działający adres bazowy to `https://raw.githubusercontent.com/Zwolio2020/PC-Price-Monitor/main/public`. GitHub Raw ma własny cache, więc minuta pobrania w telefonie nie musi być minutą publikacji. Nie wpisuj do widżetu adresu z przykładowymi nazwami konta i repozytorium.

## Podłączenie KWGT v8

Odczytano rzeczywiste MyPC-v8.kwgt i PCMarket-v8.kwgt użytkownika. Warianty MyPC-v8-online.kwgt i PCMarket-v8-online.kwgt zachowują format KWGT 3.82 (release 382619510, version 18), rozmiar 600×600, wszystkie elementy wizualne i układ v8. Zachowano oryginalne miniatury. Usunięto zbędne dosłowne znaki ukośnika przed cudzysłowami w formułach i dopasowano nazwy kategorii do danych.

Okresy wyróżniono osobnymi fioletowymi tłami: aktywny jasnofioletowy z ciemnym napisem, pozostałe ciemnofioletowe; wybór części/kategorii pozostał niebieski.

Dotyk przycisków przeniesiono z napisów na osobne przezroczyste prostokąty nad całą zawartością: zakładki 220×40, okresy 88×26, kategorie 88×24, okna historii 110×24 jednostki Kustom. Prostokąty kategorii, okresów i okien mają zerowe wymiary na stronie specyfikacji; nie przechwytują jej dotknięć. Pola sąsiednich przycisków nie nachodzą na siebie w sprawdzonym modelu geometrii. Rozmiar w dp zależy od skali i launchera; wygodę dotyku trzeba potwierdzić na telefonie.

Widżety pobierają bezpośrednio przez wg(URL,json,path) pliki kwgt-my.json i kwgt-market.json z public/. Nie przenoszą dużego surowego JSON przez tekstową globalną. Adres jest już wpisany w globalnej feed. MacroDroid nie jest potrzebny, nie został skonfigurowany i nie jest wymagany do uruchomienia tego wariantu.

Wykres v8 ma do 15 rzeczywistych punktów. Ich poziome położenie odpowiada rzeczywistym odstępom czasu, pionowe wartościom i widocznej skali. Przy krótkiej historii wybrany punkt jest ograniczany do ostatniego dostępnego. Pełny pokazuje wybrany okres, detal jego ostatnią ćwiartkę, starsze poprzedni sąsiedni okres, a nowsze przywraca pełny bieżący. Puste miejsca nie są wypełniane. Bieżąca cena i procent dotyczą pełnego wybranego okresu także w trybie starsze/detal; etykiety osi i opis wybranego punktu dotyczą widocznego okna. Wykresy nie zawierają interpolowanych linii.

W wąskiej komórce zmiany znak — oznacza brak porównywalnej historii lub aktualnej ceny; wyjaśnia to stopka. Zero i brak historii są szare. Spadek jest zielony, wzrost czerwony, wybrany punkt biały. Chłodzenie ma jawnie wskazany jeden sklep FoxKomputer. Data pod wykresem dotyczy źródłowych ofert wybranej serii; data po dotknięciu punktu dotyczy obliczonego pomiaru.

Na telefonie: skopiuj oba pliki .kwgt do Pobrane albo Kustom/widgets. Dodaj KWGT 4×4 → Importuj → wybierz konkretny .kwgt → wybierz zaimportowany preset → Zapisz. Samych plików .kwgt nie rozpakowuj. Wymagane są dostęp KWGT do Internetu, działające dotknięcia i możliwość importu własnych presetów w posiadanej wersji aplikacji. Zewnętrzny ZIP z pakietem można rozpakować, ale do importu wskazuje się plik .kwgt, nie folder.

## Wyniki testów i granice

32 testy Node obejmują parsery, średnie grup sklepów, błędy źródeł, zgodność modeli, historię i migracje, daty procentów, restart oraz eksport trzech okien v8. Lokalny sprawdzacz używanego podzbioru formuł wykonał 1 701 000 ocen dla wszystkich stron, części/kategorii, okresów, okien i wyborów punktu. To kontrola składni i powiązań z JSON, nie wykonanie w silniku KWGT.

Integrację v8 opublikował poprawny przebieg [46288084361](https://github.com/Zwolio2020/PC-Price-Monitor/actions/runs/46288084361); dwa natywne pliki JSON zweryfikowano przez HTTP 200 dla 17 serii. Wcześniejszy przebieg: [46286053969](https://github.com/Zwolio2020/PC-Price-Monitor/actions/runs/46286053969). Pierwszy samoczynny przebieg przez cron-job.org został potwierdzony; szczegóły poniżej. Harmonogram 15 minut nie jest gwarancją takiego odstępu: opóźnienia GitHuba, cache Raw, cykl KWGT i uśpienie Androida mogą wydłużyć aktualizację. CenyPC ma zwykle pomiary dobowe; nie ma gwarancji gęstego wykresu 1H. Brak historii 7D/1M/6M jest poprawnym wynikiem na początku działania.

Nie wykonano importu, renderowania, dotknięć ani testu odświeżania w KWGT na Androidzie. Struktura i połączenie z publicznym JSON są sprawdzane na komputerze. Dopiero test na telefonie potwierdzi wygląd i rzeczywisty cykl odświeżania w danej konfiguracji.

Dokumentacja formuł: [WG](https://docs.kustom.rocks/docs/reference/functions/wg/), [TC](https://docs.kustom.rocks/docs/reference/functions/tc/), [MU](https://docs.kustom.rocks/docs/reference/functions/mu/).

Dokumenty dotyczące grupowania: [historia x-kom / Neonet](https://www.x-kom.pl/kariera/historia-x-komu), [sieci Grupy AB](https://www.ab.pl/press_news_story/grupa-ab-podsumowuje-pierwszy-kwartal-2025-roku/). Pełne adresy produktów są w `config.json`.

## Poprawka v8.2 po próbie na telefonie

Użytkownik zgłosił wolne przełączanie, rozjeżdżanie ceny i nakładające się daty osi. Nowe presety v8.2 ONLINE korzystają z kwgt-fast-my.json i kwgt-fast-market.json. Dwa wspólne odczyty wg zwracają krótki tekst podsumowania i widocznego okna; elementy widżetu korzystają lokalnie z tc(split). Nie przechowujemy całego JSON w globalnej tekstowej. Adres aktualizacji zmienia się co 15 minut zamiast co minutę; wybór części i okresu nie zmienia adresu pobieranego pliku. Cache KWGT i GitHuba nadal obowiązuje.

Cena i procent mają osobne pola o stałej szerokości i jednej linii. Cztery etykiety czasu leżą na stałych, rozdzielonych miejscach i opisują równomierne chwile wybranego okna. Punkty nadal zajmują rzeczywiste położenia czasowe. Data oraz wartość wybranego punktu są w jednym wierszu, a drugi wiersz nie powtarza daty. Fioletowe okresy i pełne pola dotyku zachowano.

33 testy Node przechodzą. Weryfikacja podzbioru formuł obejmuje 1 670 400 ocen oraz regresję skupionych dat i wydzielonych pól ceny/procentu. Zmniejszenie liczby wyrażeń internetowych jest potwierdzone strukturalnie; czas przełączenia i wygląd nowej wersji w Androidzie nie są zmierzone. Nie obiecujemy natychmiastowej reakcji bez próby na telefonie. Metoda cen i historia nie zmieniają się.


## Automatyczne zbieranie cen — stan zweryfikowany

29.11.2026 podłączono cron-job.org. Zadanie 8972805 ma harmonogram 11,26,41,56 * * * *, Europe/Warsaw, i jest włączone. Test dał HTTP 204 i poprawny przebieg [46314486760](https://github.com/Zwolio2020/PC-Price-Monitor/actions/runs/46314486760). Sam zegar następnie uruchomił zadanie o 29.11.2026 22:56:00, co potwierdzono w historii cron-job.org. Żądanie zakończyło się HTTP 204, a przebieg [46314910642](https://github.com/Zwolio2020/PC-Price-Monitor/actions/runs/46314910642) przeszedł testy, pobieranie i publikację. Publiczne dane obu widżetów zostały ponownie sprawdzone.

W GitHubie te przebiegi mają techniczny typ workflow_dispatch i mogą być opisane jako Manually run, ponieważ usługa wywołuje endpoint API; nie oznacza to ręcznego kliknięcia przez użytkownika. Dowodem automatu jest historia wykonania cron-job.org i zgodny czas przebiegu GitHuba. Komputer użytkownika nie musi działać. Nie trzeba ponownie importować widżetów.

Osobny token jest ograniczony do repozytorium PC-Price-Monitor, z Actions: read/write i wymaganym Metadata: read. Zapisano go wyłącznie w panelu cron-job.org, bez kopiowania do kodu, paczki lub czatu. Wygasa 27.02.2027; przed tą datą trzeba go odnowić w GitHubie i podmienić w panelu cron-job.org. Odwołanie tokenu lub jego wygaśnięcie zatrzyma zewnętrzne uruchamianie. Szablon job-template.json celowo jest wyłączony i ma wyłącznie znacznik zastępczy tokenu.

Automatyzacja nie gwarantuje zmiany cen przy każdym przebiegu, dostępności wszystkich sklepów ani odświeżenia telefonu w tej samej sekundzie. Porównywarka nadal dostarcza zwykle obserwacje dobowe. Blokady źródeł, cache i uśpienie Androida zachowują dotychczasowe ograniczenia. Nie zmieniono metody cen ani historii.
