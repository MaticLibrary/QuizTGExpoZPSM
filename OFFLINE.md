# Quiz - dokumentacja trybu offline i lokalnego magazynowania danych

Dokument opisuje pełny sposób działania mechanizmów pamięci lokalnej, pobierania quizów, trybu offline oraz zapisywania i wyświetlania wyników.

## 1. Cel aplikacji

Aplikacja Quiz pobiera dane z serwera, ale może nadal działać po utracie połączenia internetowego. Mechanizm jest zbudowany tak, aby ekrany nie znały bezpośrednio źródła danych. Nie decydują one, czy dane pochodzą z serwera, SQLite ani pamięci przeglądarki. Podejmowanie tej decyzji należy do warstwy repozytorium.

Główne cele:

- pobieranie i zapisywanie listy quizów,
- pobieranie i zapisywanie pytań tylko dla otwieranej karty testu,
- ograniczenie pobierania listy testów do raz dziennie,
- możliwość ręcznego pobrania najnowszych testów,
- umożliwienie rozwiązania zapamiętanego quizu bez internetu,
- zapis wyniku na urządzeniu niezależnie od dostępności sieci,
- pokazanie wyników zapisanych lokalnie i pobranych z serwera,
- pokazanie użytkownikowi, skąd pochodzą aktualnie widoczne dane.

## 2. Warstwy aplikacji

### 2.1. Ekrany

Ekrany nie komunikują się bezpośrednio z cache'em.

Najważniejsze ekrany:

- `screens/HomeScreen.tsx` - lista testów i przyciski pobrania oraz trybu offline,
- `screens/QuizScreen.tsx` - pobranie, tasowanie i wyświetlanie pytań,
- `screens/ScoreScreen.tsx` - wpisanie pseudonimu i zapis wyniku,
- `screens/ResultsScreen.tsx` - lista wyników lokalnych i serwerowych,
- `navigation/DrawerContent.tsx` - przełącznik trybu offline, losowy test i ręczne pobranie.

Ekrany korzystają z prostych funkcji repozytorium:

- `getTests()` - pobranie lub odczyt listy testów,
- `getTasks(testId)` - pobranie lub odczyt pytań jednego testu,
- `getJSON()` i `setJSON()` - odczyt i zapis wyników oraz dodatkowego cache'a.

### 2.2. Warstwa tłumacząca API

Plik `api/adapters.ts` tłumaczy odpowiedź serwera na obiekty używane przez aplikację.

Obiekty docelowe:

- `TestSummary` - `id`, `name`, `description`, `numberOfTasks`,
- `Task` - `question`, `answers`, `duration`,
- `Answer` - `content`, `isCorrect`,
- `Result` - `id`, `nick`, `score`, `total`, `type`, `date`.

Dzięki temu ekrany nie zależą od nazw pól zwracanych przez serwer. Pole serwerowe może mieć kilka wariantów nazw, ale aplikacja otrzymuje zawsze ten sam typ TypeScript.

Przykład:

```text
Odpowiedź serwera
        |
        v
api/adapters.ts
        |
        v
Obiekt aplikacji
        |
        v
HomeScreen / QuizScreen / ResultsScreen
```

### 2.3. Warstwa sieciowa

Plik `api/remote.ts` wykonuje operacje HTTP:

- pobranie listy testów,
- pobranie pytań pojedynczego testu,
- pobranie ostatnich wyników,
- wysłanie wyniku.

Plik `api/client.ts` dodaje limit czasu 12 sekund do zapytań HTTP. Po przekroczeniu czasu zapytanie jest przerywane przez `AbortController`.

Adresy API znajdują się w jednym miejscu w `api/config.ts`:

- wersja webowa korzysta z `http://localhost:3001/quiz`,
- aplikacja natywna korzysta z `https://tgryl.pl/quiz`.

### 2.4. Proxy localhost

`npm run start:web` uruchamia Expo oraz serwer proxy z `scripts/quiz-api-proxy.mjs`.

Proxy działa pod adresem `http://127.0.0.1:3001`. Jest potrzebne na stronie webowej, ponieważ bezpośrednie pobieranie `https://tgryl.pl/quiz/*` z przeglądarki może zostać zablokowane przez CORS.

Proxy przekazuje zapytania GET i POST do `tgryl.pl` oraz dodaje nagłówki CORS. Gdy proxy działa podczas uruchamiania aplikacji, skrypt startowy nie uruchamia drugiej kopii na zajętym porcie.

## 3. Pamięć lokalna

## 3.1. SQLite - Expo i urządzenia mobilne

Plik `db/database.ts` otwiera bazę SQLite tylko raz i trzyma jeden uchwyt `quiz.db`.

Schemat składa się z tabel:

```sql
CREATE TABLE IF NOT EXISTS tests (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  numberOfTasks INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  testId TEXT PRIMARY KEY NOT NULL,
  payload TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
```

### Tabela tests

Tabela `tests` przechowuje listę testów w kształcie aplikacji:

- `id`,
- `name`,
- `description`,
- `numberOfTasks`.

Dane serwera nie są zapisywane bez tłumaczenia. W bazie nie powinny leżeć surowe pola API.

### Tabela tasks

Tabela `tasks` przechowuje pytania jednego testu.

- Kluczem jest `testId`.
- Pytań nie pobiera się dla wszystkich testów naraz.
- Każdy test ma jeden JSON zapisany w kolumnie `payload`.
- W pierwszym otwarciu testu pytania są pobierane z serwera i zapisane w bazie.
- Kolejne otwarcie może użyć danych z cache'a.

JSON jest odpowiedni, ponieważ dla jednego testu pytania są zawsze odczytywane jako jedna całość.

### Tabela meta

Tabela `meta` przechowuje dane techniczne.

Obecnie główną wartością jest:

```text
key   = tests.lastSync
value = data ISO 8601 ostatniego udanego pobrania
```

Przykład wartości:

```text
2026-12-15T14:43:29.245Z
```

Format ISO pozwala poprawnie porównywać daty i nie zależy od języka interfejsu.

## 3.2. AsyncStorage - wersja webowa i wyniki

Na przeglądarce Expo SQLite nie jest stosowane jako główny cache. Dane są buforowane w `@react-native-async-storage/async-storage`.

W wersji webowej używane są klucze:

```text
quiz.tests.cache       - lista testów
quiz.tests.sync        - data ostatniej synchronizacji testów
quiz.tasks.cache.<id>  - pytania konkretnego testu
quiz.results           - wyniki zapisane na urządzeniu
quiz.offlineMode       - stan ręcznego trybu offline
quiz.termsAccepted     - zgoda użytkownika
```

Wyniki działają jednakowo dla Expo Web i aplikacji natywnej, ponieważ są zapisane przez `getJSON()` i `setJSON()` z `storage/storage.ts`.

## 4. Repozytorium - jedyne miejsce wyboru źródła danych

Główną decyzję podejmuje `db/repository.ts`.

Ekrany nie sprawdzają bezpośrednio, czy dane pochodziły z sieci. Otrzymują wynik z funkcji repozytorium i mogą jedynie sprawdzić, jakie ma on źródło:

```text
source = "fresh" - dane świeżo pobrane z serwera
source = "cache" - dane odczytane z pamięci urządzenia
```

Repozytorium nie pozwala ekranowi decydować o bazie, sieci lub cache'u.

## 5. Pobieranie listy testów

## 5.1. Funkcja getTests()

Funkcja `getTests(force = false)` działa według następującego przepływu:

1. Odczytuje testy z SQLite albo AsyncStorage.
2. Odczytuje datę ostatniej udanej synchronizacji.
3. Jeśli `force === false`, tryb offline nie jest włączony, testy nie są starsze niż dobę i lista nie jest pusta:
   - zwraca dane z pamięci,
   - nie pobiera danych z serwera.
4. Jeśli użytkownik włączył ręczny tryb offline:
   - zwraca cache,
   - gdy cache jest pusty, zwraca czytelny błąd braku danych.
5. W pozostałych przypadkach próbuje pobrać testy z serwera.
6. Po udanym pobraniu zapisuje testy i aktualizuje datę synchronizacji.
7. Po nieudanym pobraniu zwraca cache, jeśli istnieje.
8. Gdy sieć i cache są puste, zwraca informację o braku danych.

Przepływ można przedstawić w skrócie:

```text
getTests(force)
  |
  +-- force=false i mniej niż dobę + cache --> cache
  |
  +-- tryb offline + cache --> cache
  |
  +-- tryb offline i pusty cache --> komunikat braku danych
  |
  +-- próba sieci
        |
        +-- sukces --> zapis cache + data sync + dane świeże
        |
        +-- błąd + cache --> cache
        |
        +-- błąd i pusty cache --> komunikat błędu
```

## 5.2. Reguła doby

Funkcja `isStale(lastSync, now)` znajduje się w `db/freshness.ts`.

Stała:

```text
24 godziny = 86 400 000 milisekund
```

Logika:

- brak daty synchronizacji oznacza, że dane są przestarzałe,
- wiek większy lub równy 24 godzinom oznacza pobranie potrzebne,
- wiek mniejszy niż 24 godziny oznacza cache świeży,
- ujemny wiek, wynikający z cofnięcia zegara, jest traktowany jako przestarzały.

Funkcja nie odczytuje `Date.now()` wewnątrz siebie. Powyżej przekazywane są jawnie `lastSync` i `now`, dzięki czemu można ją testować bez czekania do następnego dnia.

Testy jednostkowe obejmują:

- dane świeże,
- dane starsze niż dobę,
- brak synchronizacji,
- cofnięty zegar urządzenia.

## 5.3. Ręczne pobranie najnowszych

Pobranie ręczne przekazuje `force=true` do `getTests()`.

Parametr force:

- omija regułę doby,
- odtwarza pobranie z serwera,
- jest dostępny przyciskiem na ekranie głównym,
- jest dostępny jako przycisk w szufladzie,
- po nieudanym pobraniu nadal może zwrócić cache.

Ręczne pobranie nie oznacza automatycznego wyłączenia trybu offline. Jeśli tryb offline jest aktywny, repozytorium używa pamięci urządzenia zamiast próby sieci.

## 6. Pobieranie pytań testu

Funkcja `getTasks(testId, force = false)` działa dla pojedynczego testu.

Przepływ:

1. Odczytanie bufora testu z SQLite albo klucza `quiz.tasks.cache.<id>`.
2. Jeśli tryb offline jest włączony:
   - zwrócenie zapisanych pytań,
   - błąd tylko wtedy, gdy dane dla tego testu nie zostały wcześniej pobrane.
3. W trybie online:
   - pobranie pytań z serwera,
   - zapis pobranego JSON/obiektów do cache,
   - zwrócenie pytań jako danych świeżych.
4. Po błędzie sieci:
   - zwrócenie bufora testu,
   - brak ekranu błędu, jeśli ten test był wcześniej pobrany.

Pytania nie są pobierane dla wszystkich testów naraz. Zmniejsza to użycie sieci i oszczędza transfer.

## 7. Losowanie i tasowanie

Mechanizm znajduje się w `db/shuffle.ts`.

## 7.1. Fisher-Yates

Lista jest tasowana przez algorytm Fishera-Yatesa.

```ts
export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
```

Funkcja:

- nie zmienia oryginalnej listy,
- tworzy kopię danych,
- wykonuje losowanie poprawne statystycznie,
- nie używa nieprzewidywalnego sortowania przez `sort(() => Math.random() - 0.5)`.

## 7.2. Tasowane obiekty

Tasowane są:

- testy na ekranie głównym,
- testy na liście szuflady,
- kolejność pytań,
- odpowiedzi w każdym pytaniu.

Odpowiedzi są tasowane razem z obiektem pytania. Poprawność odpowiedzi jest częścią obiektu, więc odpowiedź nie może zostać przypisana do innego pytania.

## 7.3. Stabilność kolejności

Tasowanie jest wykonane w `useMemo`, zależnym od danych pobranych z repozytorium.

Nie jest wykonywane wprost w treści przerysowywanego komponentu. Dzięki temu:

- kolejność odpowiedzi nie zmienia się po naciśnięciu odpowiedzi,
- kolejność nie zmienia się podczas obrotu ekranu,
- kolejność nie zmienia się przy ponownym renderowaniu,
- tasowanie nie wykonuje się przy każdym ustawieniu stanu timera.

## 7.4. Losowy test

Funkcja `pickOne()` zwraca jeden losowy element lub `undefined`, gdy lista jest pusta.

Pozycja „Losowy test”:

- pobiera losowy test z aktualnej listy,
- otwiera ekran quizu,
- nic nie robi, jeśli lista jest pusta,
- nie zgłasza niepotrzebnego błędu przy pustej liście.

## 8. Tryb offline

## 8.1. Ręczny przełącznik

Stan trybu jest obsługiwany przez `api/offline.ts`.

Klucz:

```text
quiz.offlineMode
```

Wartości:

```text
true  - tryb offline jest aktywny
false - tryb offline jest wyłączony
```

Stan jest zapisywany w AsyncStorage i inicjalizowany po uruchomieniu aplikacji.

Przełącznik jest dostępny:

- na ekranie głównym obok przycisku pobrania,
- w szufladzie obok pozycji listy.

Aktywacja trybu offline:

- blokuje pobieranie testów z repozytorium,
- blokuje pobieranie nowych pytań z repozytorium,
- nakazuje użycie cache,
- zmienia pasek stanu na informację o danych pamięci.

Wyłączenie trybu offline:

- przywraca normalne pobieranie,
- pozwala ponownie pobrać dane z serwera,
- nie usuwa zapisanej pamięci cache.

## 8.2. Automatyczna informacja o sieci

`api/network.ts` używa `@react-native-community/netinfo`.

Hook `useIsOnline()` obserwuje:

- `state.isConnected`,
- `state.isInternetReachable`.

Dostępność internetu jest uznana za prawdziwą tylko wtedy, gdy połączenie istnieje i urządzenie zgłasza dostępność internetu.

Nasłuch jest odsubskrybowywany w zwrotnej funkcji `useEffect`.

Pamiętać należy, że NetInfo jest tylko wskazówką. Nie zastępuje obsługi błędu HTTP lub nieosiągalnego serwera. `request()` nadal sprawdza odpowiedź HTTP i może przerywać zapytanie po przekroczeniu limitu czasu.

## 8.3. Pasek źródła danych

Na ekranie głównym widoczny jest pasek informacyjny:

- żółty - tryb offline albo brak internetu,
- jasno szary - tryb online,
- tekst informuje o cache lub świeżych danych serwera.

Na ekranie quizu pojawia się informacja:

- „Pytania z pamięci urządzenia”,
- „Pytania pobrane ze serwera”.

Dzięki temu użytkownik zawsze zna pochodzenie aktualnie widocznych danych.

## 9. Zapisywanie wyniku

Wynik jest obsługiwany przez `screens/ScoreScreen.tsx`.

Rezultat powstaje z:

- pseudonimu wpisanego przez użytkownika,
- liczby zdobytych punktów,
- liczby wszystkich pytań,
- nazwy testu,
- daty w formacie `RRRR-MM-DD`,
- unikalnego identyfikatora `${Date.now()}-${testId}`.

## 9.1. Kolejność zapisania

Po naciśnięciu „Zapisz i wyślij wynik” aplikacja wykonuje następujące kroki:

1. Sprawdza, czy pseudonim nie jest pusty.
2. Tworzy obiekt wyniku.
3. Odczytuje poprzednie wyniki z `quiz.results`.
4. Dodaje nowy wynik na początek listy albo zastępuje wynik o tym samym identyfikatorze.
5. Zapisuje całą listę lokalnie.
6. Jeśli tryb offline jest aktywny albo NetInfo zgłasza brak internetu:
   - nie wysyła wyniku,
   - pozostawia go w pamięci,
   - pokazuje status „Zapisano na tym urządzeniu”.
7. W trybie online próbuje wysłać wynik do serwera.
8. Po sukcesie pokazuje „Wysłano na serwer i zapisano na tym urządzeniu”.
9. Po błędzie pokazuje „Zapisano na tym urządzeniu. Nie udało się wysłać”.

Lokalny zapis jest wykonywany przed próbą wysyłki. Oznacza to, że utrata sieci podczas wysyłania nie usuwa wyniku.

## 9.2. Kolejka wysyłkowa

Aplikacja nie posiada obecnie automatycznej kolejki wysyłkowej.

Jeśli wynik nie został wysłany:

- pozostaje zapisany lokalnie,
- jest widoczny w sekcji Wyniki,
- nie jest automatycznie wysyłany ponownie po powrocie sieci,
- może zostać wysłany ponownie dopiero po ponownym uruchomieniu właściwego przepływu wysyłania.

Kolejka oczekujących wyników byłaby osobnym mechanizmem i nie jest częścią bieżącego projektu.

## 10. Sekcja Wyniki

`screens/ResultsScreen.tsx` łączy wyniki:

- lokalne z `quiz.results`,
- serwerowe z endpointu wyników.

## 10.1. Tryb online

W trybie online funkcja ekranu:

1. Odczytuje wyniki lokalne.
2. Próbuje pobrać wyniki z serwera.
3. Łączy obie listy.
4. Usuwa duplikaty.
5. Sortuje wyniki według daty i identyfikatora.

Gdy serwer nie odpowiada, ale są wyniki lokalne:

- aplikacja pokazuje wyniki lokalne,
- nie zastępuje ich ekranem błędu.

Gdy serwer i lokalna lista są puste:

- pokazuje „Nie ma jeszcze żadnych wyników”.

## 10.2. Tryb offline

W trybie offline sekcja Wyniki:

- nie podejmuje próby pobrania z serwera,
- odczytuje wyniki z `quiz.results`,
- pokazuje pasek „Tryb offline - wyniki z urządzenia”.

## 10.3. Pokazywane pola

Każdy wiersz wyniku pokazuje:

- pseudonim,
- nazwę testu,
- datę,
- wynik `zdobyte punkty / suma punktów`.

Jeśli serwer zwróci brak nazwy testu, aplikacja pokazuje tekst zastępczy „Test”. Jeśli pseudonim jest pusty, pokazuje „Nieznany użytkownik”.

## 10.4. Normalizacja danych wyników

Warstwa adaptera normalizuje datę serwera.

Serwer może zwracać:

```text
YYYY-DD-MM
```

Aplikacja przekłada to na format używany przez interfejs:

```text
YYYY-MM-DD
```

Ta normalizacja pomaga usuwać duplikaty wyników i pozwala poprawnie sortować listę.

## 11. Tasowanie odpowiedzi i wynik

Kolejność odpowiedzi jest losowana raz dla każdego pobranego zestawu pytań.

Tym samym:

- pozycja poprawnej odpowiedzi może się zmienić,
- zaznaczenie odpowiedzi nie zmienia kolejności pozostałych odpowiedzi,
- obrócenie ekranu nie tasuje pytania ponownie,
- zachowana jest odpowiedź `isCorrect` dla swojego `content`.

Wynik liczy wybór odpowiedzi bez możliwości wielokrotnego zaliczenia tego samego pytania. Licznik postępu przechodzi od `index + 1` do liczby pytań.

## 12. Rozdzielenie źródeł danych

Źródła danych są rozdzielone według obowiązków:

| Element | Źródło danych |
|---|---|
| Lista testów | repozytorium `getTests()` |
| Pytania testu | repozytorium `getTasks()` |
| Wyniki lokalne | AsyncStorage `quiz.results` |
| Wyniki serwerowe | endpoint `/quiz/results?last=20` |
| Tryb offline | AsyncStorage `quiz.offlineMode` |
| Lista testów web | AsyncStorage `quiz.tests.cache` |
| Pytania testu web | AsyncStorage `quiz.tasks.cache.<id>` |
| Lista testów native | SQLite tabela `tests` |
| Pytania native | SQLite tabela `tasks` |
| Data synchronizacji native/web | SQLite `meta` albo AsyncStorage |

## 13. Ograniczenia i świadome decyzje

Obecna wersja:

- nie synchronizuje automatycznie wyników oczekujących na wysłanie,
- nie obsługuje wielu użytkowników,
- nie szyfruje lokalnej bazy,
- nie pobiera pytań dla wszystkich testów z góry,
- nie tworzy osobnej kolejki wysyłkowej,
- nie pokazuje osobnego statusu każdego wyniku jako wysłanego lub oczekującego,
- używa SQLite na urządzeniach natywnych,
- używa AsyncStorage na wersji webowej,
- traktuje NetInfo jako wskazówkę, a nie zastępstwo dla sprawdzenia serwera.

Świadoma granica kursowa i projektu: wynik zapisuje się lokalnie, ale może zostać wysłany dopiero przez ręczny lub kolejny właściwy mechanizm wysyłania.

## 14. Jak uruchomić wersję webową i proxy

Z katalogu projektu:

```powershell
npm run start:web
```

Skrypt uruchamia:

- proxy API na `http://127.0.0.1:3001`,
- Expo Web na wolnym porcie, zwykle `8081` lub `8082`.

Jeśli proxy działa już wcześniej, skrypt Expo nie uruchamia drugiego serwera proxy na tym samym porcie.

## 15. Jak sprawdzić funkcje manualnie

## 15.1. Lista testów w trybie online

1. Uruchom aplikację z działającym proxy.
2. Otwórz ekran główny.
3. Sprawdź, że na pasku widnieje informacja o świeżych danych.
4. Sprawdź, że lista wyświetla testy.
5. Naciśnij „Pobierz najnowsze”.
6. Sprawdź ponownie listę i pasek danych.

## 15.2. Zmiana kolejności

1. Otwórz ekran główny kilka razy.
2. Sprawdź, czy kolejność testów może się zmieniać.
3. Otwórz test.
4. Zaznacz odpowiedź.
5. Sprawdź, czy kolejność odpowiedzi nie zmienia się przy zmianie pytania lub obrocie ekranu.

## 15.3. Tryb offline

1. Najpierw pobierz i otwórz przynajmniej jeden test przy działającej sieci.
2. Włącz „Tryb offline” na ekranie głównym lub przełącznik w szufladzie.
3. Zamknij i ponownie uruchom aplikację.
4. Sprawdź, że lista testów nadal jest dostępna.
5. Otwórz wcześniej pobrany test.
6. Sprawdź, że pytania nadal działają.
7. Sprawdź pasek „Tryb offline - dane z pamięci urządzenia”.

## 15.4. Offline przy pustym cache

1. Wyłącz sieć i tryb offline przed pierwszym pobraniem testów.
2. Uruchom aplikację bez zapisanych danych.
3. Sprawdź czytelny komunikat o braku danych.
4. Sprawdź, że aplikacja nie zawiesza się na aktywnym spinnerze.

## 15.5. Ręczne pobranie offline

1. Włącz tryb offline.
2. Naciśnij „Pobierz najnowsze”.
3. Sprawdź, że aplikacja użyje cache zamiast próbować pobierać z serwera.
4. Sprawdź komunikat źródła danych.

## 15.6. Zapis wyniku online

1. Rozwiąż cały quiz.
2. Wpisz pseudonim.
3. Naciśnij „Zapisz i wyślij wynik”.
4. Sprawdź status „Wysłano na serwer i zapisano na tym urządzeniu”.
5. Otwórz sekcję Wyniki.
6. Sprawdź pseudonim, nazwę testu, datę i wynik.

## 15.7. Zapis wyniku offline

1. Włącz tryb offline.
2. Rozwiąż cały wcześniej pobrany quiz.
3. Wpisz pseudonim.
4. Naciśnij „Zapisz i wyślij wynik”.
5. Sprawdź status „Zapisano na tym urządzeniu”.
6. Otwórz sekcję Wyniki.
7. Sprawdź, że wynik jest widoczny.
8. Zamknij i ponownie uruchom aplikację.
9. Sprawdź, że wynik nadal jest dostępny.

## 15.8. Powrót sieci

1. Po zapisaniu wyniku offline wyłącz tryb offline.
2. Otwórz sekcję Wyniki.
3. Sprawdź, że wynik lokalny jest dostępny.
4. Sprawdź, że sekcja może jednocześnie pobrać wyniki serwerowe.

## 16. Testy i weryfikacja

Testy jednostkowe uruchamia się poleceniem:

```powershell
npm test
```

Pełne sprawdzenie typów:

```powershell
npx tsc --noEmit
```

Testowane elementy:

- tłumaczenie pól odpowiedzi serwera,
- pomijanie błędnych wpisów list,
- reguła doby i cofnięcie zegara,
- tasowanie Fishera-Yatesa,
- wybór losowego testu,
- merge wyników lokalnych i serwerowych,
- usuwanie duplikatów,
- sortowanie wyników według dat,
- normalizacja dat serwerowych.

## 17. Najważniejsze pliki

- `db/database.ts` - baza SQLite i przygotowanie tabel,
- `db/freshness.ts` - reguła doby,
- `db/repository.ts` - wybór sieci, SQLite lub AsyncStorage,
- `db/shuffle.ts` - tasowanie i losowy test,
- `api/offline.ts` - ręczny tryb offline,
- `api/network.ts` - informacja o stanie NetInfo,
- `api/useRemote.ts` - ładowanie danych i limity czasu,
- `api/adapters.ts` - tłumaczenie odpowiedzi serwera,
- `api/remote.ts` - operacje HTTP,
- `api/config.ts` - adresy API,
- `storage/storage.ts` - AsyncStorage i wyników,
- `screens/HomeScreen.tsx` - lista testów i przełącznik offline,
- `screens/QuizScreen.tsx` - pytania i tasowanie,
- `screens/ScoreScreen.tsx` - zapis i wysłanie wyniku,
- `screens/ResultsScreen.tsx` - lista wyników,
- `navigation/DrawerContent.tsx` - losowy test i szybkie akcje,
- `scripts/quiz-api-proxy.mjs` - proxy API dla Expo Web,
- `scripts/start-web.mjs` - wspólne uruchamianie Expo i proxy.
