# Archiwum obliczeń

Plik `before-exact-shop-group-fix.json`, jeśli powstał, zawiera surowe odczyty i stare obliczenia sprzed poprawki rozpoznawania nazw sklepów. Błąd dopasowania fragmentu `xkom` do nazwy `FoxKomputer` powodował łączenie dwóch różnych sklepów. Te stare wyliczone szeregi i bazy indeksów są wyłączone z aktywnej historii. Nie porównujemy nowych cen z obliczeniami wykonanymi błędną metodą. Surowe ceny, adresy i daty pozostają dowodem tego, co pobrano.

`before-single-cooler-config.json` i `before-single-cooler-policy.json` zachowują konfigurację oraz stan sprzed zatwierdzenia jednej oferty chłodzenia FoxKomputer. Ta zmiana zachowuje aktywną historię innych części i indeksów; nie resetuje ich baz. Nowa cena chłodzenia i suma powstają od rzeczywistego dostępnego odczytu, bez uzupełniania okresów wstecz.
