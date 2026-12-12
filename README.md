# Moje dodatkowe osiagniecia (datapack, Minecraft 26.3)

## Co jest w srodku
Nowa zakladka "Moje Osiagniecia" z drzewkiem:

```
root  (nether star)
 └── kolekcjoner   - zdobadz diament            (+10 XP)
      └── smakosz  - zjedz zlote jablko          (+25 XP)
           └── pogromca_smokow - zabij Smoka Endu (+100 XP)
```

## Instalacja
1. Skopiuj **caly ten folder** do:
   `%APPDATA%\.minecraft\saves\<nazwa_swiata>\datapacks\`
2. Wejdz do swiata i wpisz `/reload`
3. Sprawdz `/datapack list` - powinien byc na liscie

## Testowanie
- Nadaj osiagniecie: `/advancement grant @s only mojpack:kolekcjoner`
- Cofnij: `/advancement revoke @s only mojpack:kolekcjoner`
- Ekran osiagniec: klawisz L

## Wersja
Projekt jest zrobiony pod **Minecraft Java 26.3** (data pack format 121.0).
`pack.mcmeta` uzywa `min_format` / `max_format` = `[121, 0]`.
Na innej wersji zmien oba na format tej wersji - gra w bledzie poda oczekiwana wartosc.
Nie dodawaj pola `pack_format` (od formatu 82 jest niedozwolone).
