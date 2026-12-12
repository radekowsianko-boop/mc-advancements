# Projekt: datapack z dodatkowymi osiagnieciami

## Fakty o projekcie
- Repozytorium: https://github.com/radekowsianko-boop/mc-advancements
- Minecraft Java **26.3**, data pack format **121.0**
- `pack.mcmeta` uzywa `min_format: [121, 0]` i `max_format: [121, 0]`
  (NIE uzywaj `pack_format` ani `supported_formats` — od formatu 82 sa niedozwolone)
- To **datapack**, nie mod. Zero Javy, tylko JSON + `.mcfunction`
- Namespace: `mojpack`
- Foldery w liczbie pojedynczej: `data/mojpack/advancement/`,
  `data/mojpack/function/`, `data/mojpack/recipe/`, `data/minecraft/tags/function/`

## Zasady
- NIE zmieniaj formatu ani wersji bez pytania.
- JSON musi byc poprawny: bez przecinkow na koncu, proste cudzyslowy.
- ID = sciezka pliku: `mojpack:kolekcjoner` -> `data/mojpack/advancement/kolekcjoner.json`.
- Nowe osiagniecia podpinaj przez `"parent": "mojpack:..."`, zeby tworzyly drzewko.
- Tytuly i opisy po polsku bez ogonkow (ASCII) — pliki zapisujemy bez BOM.

## Format 26.3 (wazne, sprawdzone w wiki)
- Icon: `{"id": "minecraft:diamond"}`
- Item predicate (inline): `{"items": "minecraft:diamond"}`
- `inventory_changed`: `conditions.items = [{"items": "minecraft:diamond"}]`
- `consume_item`: `conditions.item = {"items": "minecraft:golden_apple"}`
- `player_killed_entity` — NOWY format predykatu (od 26.2 nieznane pola sa odrzucane):
  `"entity": {"type": "minecraft:entity_properties", "entity": "this",
  "predicate": {"minecraft:entity_type": "minecraft:ender_dragon"}}`
- `changed_dimension`: `{"from": "minecraft:overworld", "to": "minecraft:the_nether"}`
- `location` / `player`: lista predykatow
  `[{"type": "minecraft:location_check", "predicate": {...}}]`
- root kategorii: trigger `minecraft:tick`, `show_toast: false`

## Testowanie (w grze)
1. `%APPDATA%\.minecraft\saves\<swiat>\datapacks\` <- wrzuc ten folder
2. `/reload`
3. `/datapack list`
4. Reczne nadanie: `/advancement grant @s only mojpack:kolekcjoner`
5. Reset: `/advancement revoke @s only mojpack:kolekcjoner`

## Generator (dodane w partii 1)
- Pliki w `data/mojpack/advancement/` sa GENEROWANE przez `node tools/generate.mjs` - nie edytuj ich recznie.
- Dane osiagniec: `tools/cats/<kategoria>.mjs` (buildery z `tools/lib.mjs`).
- Po kazdej partii: `node tools/generate.mjs` (uruchamia tez walidacje), potem commit + push.
- Czyste trigger+cel z vanilla (np. inventory_changed diamond, zabicie moba z kill_all_mobs, sam biom z adventuring_time) sa zabronione - dodaj dodatkowy warunek.
- Plan: 15 kategorii, ~1200 osiagniec; ramki ok. 70% task / 20% goal / 10% challenge.