# Pisarz – edytor dokumentów w stylu Worda na tablet

Aplikacja dla dużych tabletów z Androidem. Działa jak Word na komputerze: strony A4 z marginesami,
wstążka z kartami, tabele, listy, style, obrazy, nagłówki/stopki, spis treści, znajdź i zamień,
odczyt i zapis plików **.docx**. Dokumenty zapisują się same w pamięci aplikacji.

Cała aplikacja to zwykłe pliki w folderze `www/` (HTML + JS + CSS, bez zewnętrznych bibliotek).
Projekt Androida korzysta z WebView i pakuje te pliki do aplikacji.

## Budowanie APK

Uruchom `zbuduj.bat` z katalogu Pisarza. Skrypt kopiuje pliki z `www/` do projektu Androida, używa JDK i Android SDK z wspólnego folderu `Tools/` i zapisuje APK w `APK/Pisarz.apk`.

Przy samodzielnym budowaniu potrzebujesz JDK 17 i Android SDK z platformą API 34. Ustaw `JAVA_HOME` i `ANDROID_HOME`, skopiuj zawartość `www/` do `android/app/src/main/assets/public/`, a następnie z katalogu `android/` uruchom `gradlew.bat assembleDebug` na Windows albo `./gradlew assembleDebug` na Linuksie lub macOS. Gradle zapisze APK w `android/app/build/outputs/apk/debug/app-debug.apk`.

Do publikacji w Google Play utwórz podpisany plik AAB w Android Studio.

## Szybki test bez APK

Wystaw folder `www/` na dowolnym serwerze HTTPS i otwórz adres w Chrome na tablecie → menu → „Zainstaluj aplikację”.
Lokalnie na komputerze wystarczy dowolny serwer statyczny skierowany na `www/`.

## Co działa

- **Strona**: A4/A3/A5/B5/Letter/Legal, pionowo i poziomo, marginesy (gotowe i własne, linijka z przeciąganiem),
  automatyczny podział na strony (z kontrolą wdów i sierot), podział strony (Ctrl+Enter),
  nagłówek i stopka z numerami stron („Strona X z Y”), widok kilku stron jak w Wordzie.
- **Tekst**: czcionka, rozmiar, pogrubienie, kursywa, podkreślenie, przekreślenie, indeksy, kolory tekstu i wyróżnienia,
  zmiana wielkości liter, malarz formatów, wyczyść formatowanie.
- **Akapit**: wyrównanie (też justowanie), listy punktowane i numerowane (kilka stylów, zagnieżdżone), wcięcia, interlinia,
  odstępy przed/po, wcięcie pierwszego wiersza, znaki formatowania ¶, style (Normalny, Nagłówki 1–3, Tytuł, Podtytuł, Cytat, Kod).
- **Wstawianie**: tabele (scalanie i dzielenie komórek, cieniowanie, obramowania, zmiana szerokości kolumn przeciąganiem,
  Tab przechodzi do następnej komórki), obrazy z pliku i aparatu (zmiana rozmiaru przeciąganiem, obtekanie), linki, symbole,
  linia pozioma, data, spis treści z numerami stron.
- **Widok**: powiększanie gestem dwóch palców, okienko nawigacji po nagłówkach, linijka, tryb ciemny, liczba słów i znaków.
- **Pliki**: otwieranie .docx / .html / .txt, zapis do .docx / .html / .txt, PDF przez systemowe drukowanie, autozapis.
- **Skróty** (klawiatura Bluetooth): Ctrl+B/I/U, Ctrl+Z/Y, Ctrl+F/H, Ctrl+S, Ctrl+P, Ctrl+K, Ctrl+L/E/R/J,
  Ctrl+Enter, Ctrl+Alt+1/2/3 (nagłówki), Tab / Shift+Tab (listy i tabele).

## Czego jeszcze nie ma (uczciwie)

Word ma kilkaset funkcji i tego programu nie da się w całości odtworzyć. Brakuje m.in.: śledzenia zmian i komentarzy,
kolumn tekstu, pól tekstowych i kształtów, równań, przypisów, korespondencji seryjnej, makr, wykresów, nagłówków
różnych dla stron parzystych i nieparzystych, odczytu starego formatu .doc, odczytu i zapisu .pdf do edycji.
Import .docx jest przybliżony: proste dokumenty odtwarza dobrze, ale złożone układy (ramki, kolumny, kształty,
style tabel) mogą wyglądać inaczej. Podział na strony jest bardzo zbliżony do Worda, ale nie identyczny
(zależy od czcionek: na Androidzie nie ma Calibri, dlatego używana jest zamienna czcionka; aby wyglądało identycznie,
można dołączyć darmową czcionkę Carlito, zgodną z Calibri).

## Struktura

```
www/index.html        strona główna
www/css/app.css       wygląd
www/js/util.js        pomocnicze, zaznaczenie, historia cofania, czyszczenie HTML
www/js/layout.js      ustawienia strony, powiększenie, linijka, podział na strony
www/js/commands.js    formatowanie, listy, tabele, obrazy, szukanie, spis treści
www/js/docx.js        ZIP, eksport i import .docx
www/js/ui.js          wstążka, okna, menu Plik, zapis lokalny
www/js/app.js         start aplikacji, zdarzenia, skróty
android-patch/        plik Javy do drukowania / PDF w APK
```

Uwaga: aplikacja nie jest produktem Microsoft i nie używa jego kodu ani znaków towarowych.
