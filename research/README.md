# Koszyk PC MARKET 120

Zamrożona lista 120 różnych EAN-ów, 15 na kategorię; 89 nowych wobec poprzedniego koszyka. Źródłem identyfikatorów i ofert są publiczne strony produktowe [CenyPC](https://cenypc.pl/). Adres każdej strony jest w CSV i JSON. To jedna porównywarka agregująca wiele sklepów, a nie 120 niezależnych serwisów.

Weryfikacja z 30.11.2026: dokładny MPN/EAN, cena dodatnia PLN, nowy produkt, dostępność InStock, czas obserwacji nie starszy niż 36 godzin, minimum trzy grupy sklepów z dotychczasowym łączeniem powiązanych marek. CSV zawiera średnie zaobserwowane w czasie badania, nie obietnicę przyszłych cen. JSON zawiera daty źródła, grupy, sprzedawców, wybrane ceny i skróty SHA256 pobranych stron. Błędy przyszłych odczytów pozostają jawne w public/source-status.json.

Warstwy lower/middle/upper to po pięć modeli uporządkowanych według zweryfikowanej średniej w każdej kategorii. Dobór obejmuje różne pojemności, generacje i producentów. Wagi wszystkich 15 modeli są równe; nie posiadamy darmowych danych o udziałach sprzedaży. Nie nazywamy tego kompletnym polskim rynkiem. Oferty bazowe są sprawdzane przez ten sam parser, którego używa automatyczny skrypt.
