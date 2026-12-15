# PC Price Monitor

Zbieranie polskich cen dla widżetów MY PC i PC MARKET, bez płatnego API. Pakiet przygotowany 29.11.2026. Obsługuje rzeczywiste pliki MyPC-v8.kwgt i PCMarket-v8.kwgt przez osobne pliki JSON. Importowalne wersje ONLINE są dostarczane oddzielnie.

## Co zostało uruchomione

W chmurze dostępnych jest 8/8 części MY PC, suma zestawu i osiem indeksów PC MARKET. Zgodnie ze zgodą użytkownika z 29.11.2026 chłodzenie korzysta wyłącznie z jednej oferty FoxKomputer; jest oznaczone jako cena jednego sklepu, a nie średnia wielu sprzedawców. Po wyłączeniu Hard-PC aktywna konfiguracja obejmuje 141 unikalnych adresów dla 128 modeli (120 PC MARKET + 8 MY PC). Źródła, błędy oraz wybrane oferty są w `public/source-status.json`. Dostępność danych może się zmieniać; nie ukrywamy błędów źródeł.

Bezpośrednie źródła: Morele, Komputronik, FoxKomputer i CTI Store; Komputronik blokuje odczyt z serwera GitHuba, więc jego oferty są wówczas brane z CenyPC. Porównywarka dostarcza oferty wielu sklepów, w tym x-kom; pochodzenie pośrednie jest jawnie oznaczone `via: CenyPC`. Nie obchodzimy blokad. KR System potwierdza specyfikację zestawu 81267; ceny gotowego zestawu nie dodajemy do sumy części. Ceneo i Skąpiec nie są podłączone: nie mamy działającego dostępu partnerskiego i nie udajemy takiej integracji.

Hard-PC nie jest aktywnym źródłem chłodzenia.

## Metoda i historia

Cena modelu to średnia arytmetyczna najniższych ofert w grupach sklepów. Jedna oferta lub grupa nie dostaje dodatkowej wagi dlatego, że występuje bezpośrednio i w porównywarce. Łączymy Media Expert/Avans/Electro, x-kom/al.to/Neonet, EURO/OleOle oraz Alsen/Kakto. Wymagamy co najmniej trzech grup, dla zasilacza dwóch, a dla chłodzenia wyłącznie jednej zweryfikowanej oferty FoxKomputer. Wyjątek chłodzenia jest jawny w polach pokrycia i etykiecie podstawy ceny; suma również go wskazuje. Bez dostawy, kuponów, rat, ofert używanych, Amazon i Allegro.

Od 30.11.2026 indeksy opierają się na stałych 120 modelach: po 15 na każdą z ośmiu kategorii. Lista i ślad weryfikacji są w `research/market120.csv` oraz `research/market120-validation.json`. Dodatkowe 89 modeli mają potwierdzone identyfikatory MPN/EAN, aktualne oferty PLN i minimum trzy grupy sklepów. Każda kategoria obejmuje pięć modeli w dolnej, środkowej i górnej części cen wybranego koszyka podczas weryfikacji. To względne warstwy cenowe, nie wagi sprzedaży ani twierdzenie o reprezentatywności całego rynku. Wagi modeli są równe. Indeks 100 to początek tej historii; nie jest średnią ceną dowolnego produktu w Polsce. Jest to przekrój wielu sklepów, nie komplet całego rynku.

Nowa metoda średniej ma nową historię `state.json`. Nie mieszamy jej ze starszą historią median v3/v4 ani z danymi demonstracyjnymi. Przy zwykłej aktualizacji kodu zachowaj własny `state.json` i odpowiadającą mu konfigurację. Zmiana koszyka lub metody jest wykrywana podpisem i wymaga świadomego rozpoczęcia nowej historii.

Korekta z 29.11.2026: nazwy grup sklepów są dopasowywane w całości. FoxKomputer nie jest x-komem. Wykonana migracja `node migrate.mjs --group-fix-v2` zachowała surowe odczyty i zarchiwizowała stare obliczenia poza aktywną historią. Kolejna jawna migracja `node migrate.mjs --single-cooler`, wykonana przy wcześniejszym wdrożeniu, dopuszcza wyłącznie zatwierdzoną zmianę źródła chłodzenia i zachowuje historie pozostałych części oraz indeksów. Odmawia akceptowania innych zmian koszyka.

Wersja v8.2 (zgodność wsteczna): zakresy 1H, 1D, 7D, 1M=30 dni, 6M=180 dni do ostatniego rzeczywistego pomiaru. Brak bazy oznacza `brak historii`. Zmiana zestawu grup sklepów między bazą a końcem również ukrywa procent jako nieporównywalny. Zielony to spadek, czerwony wzrost, szary brak porównywalnej historii lub zero.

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


## Wydanie v9 i koszyk 120 modeli — 30.11.2026

Migracja `node migrate-market120.mjs` akceptuje tylko dokładnie rozpoznane rozszerzenie 31 → 120 modeli. Archiwizuje bieżący stan jako `archive/before-market120-state.json`, usuwa wyłącznie aktywne serie i bazy PC MARKET, zachowuje wszystkie punkty MY PC oraz surowe odczyty. MY PC, jego modele i wyjątek chłodzenia FoxKomputer pozostają bez zmian. Nowe indeksy startują od 100 po uzyskaniu kompletu 15 modeli. Nie łączymy starych indeksów 31 modeli z nowymi. Zwykły restart nie powtarza migracji.

Nowe widżety korzystają z `public/kwgt-v9-my.json` i `public/kwgt-v9-market.json`. Pozostawiono stare pliki v8.2, aby dotychczasowe widżety działały podczas zmiany. Nowy układ wymaga importu nowych plików .kwgt.

Przyciski 1H / 1D / 7D / 1 MIES. oznaczają odstęp między punktami: godzina, dzień kalendarzowy, tydzień od poniedziałku, miesiąc kalendarzowy, w strefie Europe/Warsaw. Bierzemy ostatni rzeczywisty pomiar w każdym przedziale. Bieżący przedział jest otwarty: jego jeden punkt aktualizuje się do ostatniej obserwacji, aż przedział się zakończy. Brak pomiaru pozostaje luką, bez powielania ceny. Okno obejmuje 15 kolejnych przedziałów; Starsze pokazuje poprzednie 15, maksymalnie dwa starsze okna. Historia pozostaje przechowywana 190 dni, więc widok miesięczny ma najwyżej około siedmiu miesięcy danych.

Procent na wykresie porównuje pierwszy i ostatni dostępny punkt widocznego okna, pod warunkiem tej samej bazy sklepów. Procenty na liście nadal oznaczają zmianę 7D. Zielona linia oznacza spadek ceny między dwoma punktami, czerwona wzrost, szara brak zmiany. Linie powstają tylko między sąsiednimi przedziałami o tej samej bazie sklepów. Zmiana bazy lub brak przedziału przerywa linię; sam odcinek nie jest dodatkowym pomiarem. Przy jednym punkcie nie ma odcinka.

Linie są natywnymi ścieżkami PATH w ShapeModule, z viewportem 100×100 opisanym w [dokumentacji Kustom](https://docs.kustom.rocks/docs/reference/svgpaths/). Nie są pobieranymi obrazkami; formularze graficzne korzystają z dwóch współdzielonych odczytów JSON. Motyw wybrany przez użytkownika: czerń i zielone akcenty. Duże obszary dotyku i rozdzielone pola ceny, procentu, dat oraz osi sprawdzono w modelu geometrii. Ich wielkość w dp i opóźnienie zależą od skali KWGT, launchera i Androida.

Częstotliwość pozyskania danych nie zmienia się przez zwiększenie koszyka: harmonogram uruchamia skrypt co 15 minut; bezpośrednie sklepy MY PC są odczytywane zgodnie z ich interwałem, CenyPC aktualizuje oferty zwykle raz dziennie. W PC MARKET brak nowego godzinowego pomiaru jest oczekiwany, gdy źródło nie ma nowszej obserwacji. Nie tworzymy godzinowych kopii danych dziennych.

Weryfikacja: 41 testów Node (w tym DST, zmienne długości miesięcy, wybór ostatniego punktu, luki, kolory odcinków, zachowanie MY PC podczas migracji). Lokalny sprawdzacz podzbioru formuł v9 przeszedł 1 292 400 ocen i 72 000 rozwiązań akcji. Testy i podglądy na komputerze nie zastępują importu, renderowania i dotyku w KWGT AOSP 3.82 na fizycznym Androidzie. Nie wykonano natywnego testu Android.


### Potwierdzenie wdrożenia v9

Automatyczny przebieg [46447372893](https://github.com/Zwolio2020/PC-Price-Monitor/actions/runs/46447372893) z 30.11.2026 zakończył się powodzeniem: testy, migracja, 89/89 nowych odczytów i publikacja. Potwierdzono pełne 15/15 modeli w każdej kategorii oraz zachowanie wszystkich dotychczasowych punktów dziewięciu serii MY PC. Dane opublikował commit `24a1fcfc4e52aa27d6f8f9948cefaf176081cdc8`. Sprawdzono HTTP 200 i kompletność ramek pod adresami JSON z dokładnym parametrem tick używanym przez widżety. Dowód: widgets/cloud-proof.json.

Końcowy audyt uwzględnił ustalenia z czatu „Limity powiadomień w ChatGPT”: 120 modeli (nie 120 serwisów), nowa baza rynku, archiwizacja 31 modeli, zachowanie MY PC i 190 dni, brak sztucznych odczytów co 15 minut. Dodatkowo poprawiono obsługę przycisku następnego punktu offline, sprawdzanie liczbowej daty danych, dotknięcie sumy zestawu i wygaszanie przycisków na granicach. Test regresji rozwiązał 430 akcji przy pustych, błędnych, przeterminowanych i przyszłych odpowiedziach bez zapisywania NaN do wyboru punktu.


## MY PC: Samsung 990 PRO 1 TB

Po zmianie konfiguracji MY PC śledzi Samsung 990 PRO 1 TB (MZ-V9P1T0BW). Stare odczyty Lexara NQ790 są archiwizowane, nie dołączane do wykresu Samsunga. Historia sumy jest zachowana; w widżecie v9 na granicy dwóch konfiguracji nie rysujemy łączącej linii ani nie liczymy procentu. PC MARKET zachowuje dotychczasowe modele i bazy. Istniejący widżet pobiera cenę oraz nazwę w podpisie wykresu bez importu. Statyczny tekst „Specyfikacja” w starszym presecie może nadal wymieniać Lexara.

## Stabilne wykresy KWGT v9 od 15.12.2026

Oba istniejące widżety korzystają z tych samych adresów JSON i pól. Plik
`widget-groups.json` ustala dla każdego modelu stałe grupy sklepów na podstawie
dostępności w 362 godzinowych zapisach od 30 listopada do 15 grudnia. Wybrano
po 2–3 grupy, preferując grupy regularnie dostępne i sprawdzane bezpośrednio.
Chłodzenie nadal korzysta tylko z FoxKomputer. Zmiana liczby pozostałych ofert
nie zmienia średniej. Do pomiaru potrzeba wszystkich grup z listy dla modelu.
W obrębie grupy liczy się najniższa dostępna cena. Wymagamy 8 części dla sumy
i 15 modeli dla każdego indeksu. Indeksy zaczynają się od 100 w pierwszym
kompletnym pomiarze przeliczonego szeregu.

Dodatkowe strony w `direct-sources.json` sprawdzamy co 4 godziny, z limitem
wieku 8 godzin. Dopasowanie wymaga zgodności EAN i MPN z konfiguracją.
Źródła i ceny widżetów zapisujemy w `public/widget-sources.json`. Starsze
widoki oraz `public/data.json` zachowują średnie ze wszystkich grup, więc
ich wyniki mogą się różnić. Historia panelu jest osobno w `state.widgetPanel`.
Jednorazowo odtworzono ją przez `node rebuild-widget-panel.mjs` z pełnej
historii Git do 32f601af, używając ostatniego zapisu każdej godziny.
Suma dla obecnego komputera obejmuje wyłącznie zestaw z Samsungiem.
Powtarzający się odczyt tych samych ofert nie tworzy pomiaru.
Gwiazdka oznacza ostatnią potwierdzoną wartość z historii. Nie uzupełniamy
luk i nie obliczamy procentów z nieporównywalnych końców zakresu.

W podsumowaniu 7D porównujemy ostatni pomiar z najbliższym godzinowo
pomiarem z dnia tygodnia sprzed siedmiu dni według czasu polskiego.
