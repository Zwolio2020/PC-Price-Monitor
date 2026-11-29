# PC Price Monitor

Zbieranie polskich cen dla widżetów MY PC i PC MARKET, bez płatnego API. Pakiet przygotowany 29.11.2026. Nie zawiera plików wyglądu KWGT v8; podłączenie ich wymaga odczytania tych konkretnych plików.

## Co zostało uruchomione

W chmurze dostępnych jest 8/8 części MY PC, suma zestawu i osiem indeksów PC MARKET. Zgodnie ze zgodą użytkownika z 29.11.2026 chłodzenie korzysta wyłącznie z jednej oferty FoxKomputer; jest oznaczone jako cena jednego sklepu, a nie średnia wielu sprzedawców. Po wyłączeniu Hard-PC aktywna konfiguracja obejmuje 52 adresy dla 39 modeli. Źródła, błędy oraz wybrane oferty są w `public/source-status.json`. Dostępność danych może się zmieniać; nie ukrywamy błędów źródeł.

Bezpośrednie źródła: Morele, Komputronik, FoxKomputer i CTI Store; Komputronik blokuje odczyt z serwera GitHuba, więc jego oferty są wówczas brane z CenyPC. Porównywarka dostarcza oferty wielu sklepów, w tym x-kom; pochodzenie pośrednie jest jawnie oznaczone `via: CenyPC`. Nie obchodzimy blokad. KR System potwierdza specyfikację zestawu 81267; ceny gotowego zestawu nie dodajemy do sumy części. Ceneo i Skąpiec nie są podłączone: nie mamy działającego dostępu partnerskiego i nie udajemy takiej integracji.

Hard-PC: porównujemy cenę widoczną z JSON-LD i sprawdzamy EAN oraz dostępność. Jego stare pole microdata `priceValidUntil=2021` nie datuje tego odczytu. Datą obserwacji strony sklepu jest rzeczywista chwila pobrania, nie data ostatniej zmiany ceny.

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

Przygotowany plik `.github/workflows/prices.yml` uruchamia standardowy runner `ubuntu-latest` co 15 minut, w minutach 7, 22, 37 i 52, oraz ręcznie przez Actions → Aktualizacja cen PC → Run workflow. Po poprawnych testach pobiera ceny i zapisuje dane w jednym commicie. Pierwszy przebieg trzeba uruchomić ręcznie, aby zweryfikować dostęp do sklepów z serwera GitHuba. Lokalne powodzenie nie dowodzi dostępności z chmury.

Repozytorium ma zawierać kod, konfigurację modeli, `state.json`, `public/` i testy wraz z małymi plikami `tests/fixtures`. Nie dodawaj `.env`, tokenów, haseł ani innych swoich plików. Wariant publiczny ujawnia listę modeli komputera, kod i zebrane publiczne ceny. Nie ingeruje w repozytorium Provincjusza.

Standardowe runnery w repozytorium publicznym są bezpłatne według [dokumentacji GitHuba](https://docs.github.com/en/billing/concepts/product-billing/github-actions). Nie używamy większych runnerów, płatnych dodatków ani przechowywania płatnych artefaktów. [Harmonogram GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) może się opóźniać, pomijać uruchomienia i wyłącza się po 60 dniach bez aktywności repozytorium. Nie jest gwarancją pracy co 15 minut.

W programie bezpośrednie strony sklepów mają odstęp 15 minut, CenyPC zwykle 24 godziny, a starzejące się dane wywołują wcześniejszy odczyt. Zwykły błąd ponawiamy po godzinie, HTTP 403/429 po sześciu godzinach. Dane porównywarki starsze niż 36 godzin i bezpośrednie starsze niż dwie godziny wypadają z obliczeń. Cały przebieg ma budżet siedmiu minut; niewykonane adresy zostaną podjęte przy kolejnym uruchomieniu.

Gdy repozytorium będzie publiczne, przykładowy adres bazowy danych to:

```text
https://raw.githubusercontent.com/NAZWA_KONTA/NAZWA_REPOZYTORIUM/main/public
```

To szablon adresu. Uruchomione repozytorium to [Zwolio2020/PC-Price-Monitor](https://github.com/Zwolio2020/PC-Price-Monitor), a działający adres bazowy to `https://raw.githubusercontent.com/Zwolio2020/PC-Price-Monitor/main/public`. GitHub Raw ma własny cache, więc minuta pobrania w telefonie nie musi być minutą publikacji. Nie wpisuj do widżetu adresu z przykładowymi nazwami konta i repozytorium.

## Podłączenie KWGT v8

Najpierw trzeba otrzymać oba pliki `.kwgt` v8 i sprawdzić nazwy ich globalnych, formuł i pól wykresu. Wygląd oraz działające przyciski mają pozostać zachowane. Nie dostarczamy przerobionej v4.1 pod nazwą v8 i nie deklarujemy, że samo `feed` wystarczy dla nieodczytanej wersji.

Format `data.json` zachowuje starsze pola `my_cpu_value`, `my_cpu_7D_pct`, `my_cpu_7D_color` i analogiczne dla pozostałych części, sumy i kategorii. Dodaje 1H, punkty, stan kolektora i oddzielne daty ostatniej próby i sukcesu. Dopasowanie do v8 i test w KWGT na Androidzie pozostają do wykonania. MacroDroid jest opcjonalny, nie został skonfigurowany na telefonie.

## Wyniki testów i granice

30 testów przechodzi: średnia, duplikaty grup, niezależność FoxKomputer, brak źródła i produktu, waluty, EAN/MPN, sprzedawca marketplace, warianty ProductGroup, wygasła cena, restart, baza godzinowa, zgodność zakresu PNG, awaria, bezpieczne migracje, zachowanie historii przy wyjątku chłodzenia, pełna suma i wykluczenie nieaktywnych źródeł ze stanu aktualizacji. Daty i ceny syntetyczne używane są tylko w tymczasowych katalogach testowych.

Dwa ręczne przebiegi zakończyły się sukcesem; drugi [46284926429](https://github.com/Zwolio2020/PC-Price-Monitor/actions/runs/46284926429) potwierdził 27 testów i bezpieczną migrację. Pierwszego przebiegu wyzwolonego samym harmonogramem jeszcze nie zaobserwowano. Pierwszy przebieg chmurowy [46284158599](https://github.com/Zwolio2020/PC-Price-Monitor/actions/runs/46284158599) przeszedł testy, pobranie i publikację. Publiczny JSON oraz pięć obrazów obejmujących różne części i wszystkie okresy dają HTTP 200; PNG zweryfikowano przez CRC i rozpakowanie obrazu. Wynik źródeł jest częściowy, zgodnie z opisem powyżej. Nie połączono jeszcze v8 ani nie wykonano testu w Androidzie. To początek prawdziwej historii, a nie gotowa historia 7D/1M/6M.

Dokumenty dotyczące grupowania: [historia x-kom / Neonet](https://www.x-kom.pl/kariera/historia-x-komu), [sieci Grupy AB](https://www.ab.pl/press_news_story/grupa-ab-podsumowuje-pierwszy-kwartal-2025-roku/). Pełne adresy produktów są w `config.json`.
