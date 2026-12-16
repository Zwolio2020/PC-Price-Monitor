# Widżety v9 — zielony motyw

Źródłowe pliki preset.json dla KWGT AOSP 3.82, release 382619510, version 18, RootLayerModule, płótno 600×600. Importowalne pliki .kwgt zawierają na głównym poziomie preset.json i dwa podglądy JPG, bez dodatkowego folderu. Dostarczone osobno użytkownikowi w folderze Pobrane. Sam JSON nie jest paczką importu.

21/22 szerokie, nienakładające się obszary dotyku. Zmiana kategorii, strony i punktu to pojedyncza lokalna akcja globalna. Przyciski interwału resetują okno do najnowszego. Współdzielone dwa odczyty JSON, bez zapytań sieciowych w modułach wizualnych. Linie są natywnymi ścieżkami, nie pobieranymi obrazkami.

Zielone i czerwone odcinki łączą wyłącznie sąsiednie przedziały o porównywalnych grupach sklepów. Bieżący punkt może się aktualizować. Brak historii nie jest uzupełniany. Przy jednym punkcie nie pojawia się linia.

local-check.json: 1 292 400 ocen używanego podzbioru formuł, 72 000 rozwiązań akcji i 430 dodatkowych akcji offline. cloud-proof.json: rzeczywisty automatyczny przebieg i kontrola publicznych danych. Test natywnego silnika KWGT, importu i dotyku na Androidzie NIE został wykonany.

Audyt można powtórzyć poleceniem `npm run check:widgets` z katalogu repozytorium po wygenerowaniu danych przez kolektor. Jest to sprawdzacz podzbioru formuł Kode w Node, nie emulator KWGT.

„Starsze” pokazuje do 14 wcześniejszych przedziałów oraz wspólny pomiar na granicy stron. Oś czasu krótszej strony obejmuje jej rzeczywisty zakres, z zachowaniem luk. Przy przerwie dłuższej niż 14 przedziałów widżet przeskakuje do wcześniejszych danych i opisuje przerwę. „Koniec” oznacza brak dalszych pomiarów. „Najnowsze” przywraca bieżący zakres. Każda strona ma własną skalę pionową i zmianę procentową od pierwszego do ostatniego punktu. Zainstalowany widżet pozwala cofnąć się o dwie strony.
