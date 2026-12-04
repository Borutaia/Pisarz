# Pisarz – edytor dokumentów w stylu Worda na tablet

Aplikacja dla dużych tabletów z Androidem. Działa jak Word na komputerze: strony A4 z marginesami,
wstążka z kartami, tabele, listy, style, obrazy, nagłówki/stopki, spis treści, znajdź i zamień,
odczyt i zapis plików **.docx**. Dokumenty zapisują się same w pamięci aplikacji.

Cała aplikacja to zwykłe pliki w folderze `www/` (HTML + JS + CSS, bez zewnętrznych bibliotek).
Do zrobienia APK służy Capacitor, który pakuje ten folder w aplikację Androida.

## Jak zrobić plik APK (jednorazowa instalacja narzędzi)

1. Zainstaluj **Node.js LTS** (https://nodejs.org) i **Android Studio** (https://developer.android.com/studio).
   Android Studio samo pobierze Android SDK i JDK.
2. W tym folderze uruchom w terminalu:

```
npm install
npx cap add android
copy android-patch\MainActivity.java android\app\src\main\java\com\pisarz\app\MainActivity.java
npx cap sync android
```

3. Zbuduj APK, jedną z dróg:
   - `npx cap open android` → w Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**, albo
   - w terminalu: `cd android` i `gradlew assembleDebug`.
4. Gotowy plik: `android\app\build\outputs\apk\debug\app-debug.apk`. Wyślij go na tablet i zainstaluj
   (trzeba zezwolić na instalację z nieznanych źródeł). Do uruchomienia bezpośrednio na tablecie
   podłączonym kablem: `npx cap run android`.

Po każdej zmianie w `www/` uruchom `npx cap sync android` i zbuduj ponownie.

Do publikacji w Google Play potrzebny jest podpisany plik AAB (Android Studio: Build → Generate Signed Bundle)
oraz własna ikona (Android Studio: File → New → Image Asset; szkic ikony jest w `www/icons/icon.svg`).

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
