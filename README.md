# MC Advancements — dodatkowe osiągnięcia do Minecrafta

Datapack dodający własne osiągnięcia (advancements) poza vanilla.

- **Repozytorium:** https://github.com/radekowsianko-boop/mc-advancements
- **Minecraft:** Java Edition **26.3**
- **Data pack format:** **121.0**
- **Namespace:** `mojpack`
- **Typ:** datapack (zero Javy — tylko JSON i `.mcfunction`)

## Aktualny stan projektu

Działa podstawa: jedna zakładka "Moje Osiagniecia" z drzewkiem 3 osiągnięć.

```
data/mojpack/advancement/
├── root.json                 zakładka (nether star), trigger: tick
├── kolekcjoner.json          zdobądź diament            +10 XP
├── smakosz.json              zjedz złote jabłko          +25 XP
└── pogromca_smokow.json      zabij Smoka Endu           +100 XP
```

Drzewko: `root -> kolekcjoner -> smakosz -> pogromca_smokow`.

Pozostałe pliki:

```
pack.mcmeta      min_format / max_format = [121, 0]
AGENTS.md        zasady projektu i format 26.3 (czyta je AI)
README.md        ten plik — opis stanu projektu
```

## Cel docelowy

Duży pack w stylu "More Advancements": **~1200 nowych osiągnięć**, których nie ma
w vanilla, podzielonych na 12–15 zakładek/kategorii. Generowane partiami po ~100
przez `tools/generate.mjs` i walidowane po każdej partii.
Szczegóły i zasady pracy: **AGENTS.md**.

## Instalacja

1. Skopiuj cały folder do:
   `%APPDATA%\.minecraft\saves\<nazwa_swiata>\datapacks\`
2. Wejdź do świata i wpisz `/reload`
3. Sprawdź: `/datapack list`

## Testowanie

```
/advancement grant @s only mojpack:kolekcjoner     nadaj
/advancement revoke @s only mojpack:kolekcjoner    cofnij
```

Ekran osiągnięć: klawisz **L**. Zmiany w plikach działają po `/reload`.

## Format 26.3 — najważniejsze

- `pack.mcmeta` używa `min_format` / `max_format` = `[121, 0]`.
  **Nie** dodawaj `pack_format` ani `supported_formats` (od formatu 82 są niedozwolone).
- Foldery w liczbie pojedynczej: `advancement/`, `function/`, `recipe/`, `tags/function/`.
- Ikona: `{"id": "minecraft:diamond"}`.
- Predykat przedmiotu: `{"items": "minecraft:diamond"}`.
- `player_killed_entity` — nowy format predykatu (od 26.2 nieznane pola są odrzucane):

```json
"entity": {
  "type": "minecraft:entity_properties",
  "entity": "this",
  "predicate": { "minecraft:entity_type": "minecraft:ender_dragon" }
}
```

Pełna lista zasad i triggerów: **AGENTS.md**.

## Praca z git

Repo lokalne jest podpięte do GitHuba. Po każdej działającej zmianie:

```powershell
git add -A
git commit -m "opis zmiany"
git push
```

## Zasady dla AI

1. Przeczytaj `AGENTS.md` przed zmianami.
2. Nie zmieniaj wersji ani formatu bez pytania.
3. Każdy JSON musi być poprawny (bez przecinków na końcu, proste cudzysłowy).
4. Tytuły i opisy po polsku bez ogonków (pliki bez BOM).
5. Nowe osiągnięcia podpinaj przez `"parent": "mojpack:<kategoria>/<id>"`.
6. Po każdej partii: walidacja JSON, sprawdzenie unikalności ID, commit + push.
