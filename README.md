# MC Advancements - More Advancements dla Minecrafta 26.3

Datapack z duza liczba NOWYCH osiagniec (advancements), ktorych nie ma w vanilla.

- **Repozytorium:** https://github.com/radekowsianko-boop/mc-advancements
- **Minecraft:** Java Edition **26.3**, data pack format **121.0**
- **Namespace:** `mojpack`
- **Typ:** datapack (tylko JSON, zero Javy)
- **Cel:** ~1200 osiagniec w 15 zakladkach (patrz plan nizej)

## Stan projektu

Pliki osiagniec w `data/mojpack/advancement/<kategoria>/` sa **generowane** - nie edytuj ich recznie.
Zrodlem prawdy sa pliki `tools/cats/<kategoria>.mjs`. Pelna lista ID: **ADVANCEMENTS.md**.

| # | Kategoria | Zakladka | Plan | Gotowe |
|---|---|---|---|---|
| 1 | `gornictwo` | Pod Ziemia | 85 | 92 |
| 2 | `walka` | Rzeznia | 100 | - |
| 3 | `przetrwanie` | Ledwo Zyje | 85 | - |
| 4 | `kuchnia` | Kuchnia i Pola | 90 | - |
| 5 | `zwierzaki` | Zoo | 80 | - |
| 6 | `eksploracja` | Wedrowiec | 90 | - |
| 7 | `nether` | Pieklo | 80 | - |
| 8 | `end` | Koniec i Kosmos | 55 | - |
| 9 | `budowanie` | Budowniczy | 90 | - |
| 10 | `redstone` | Mechanizmy | 70 | - |
| 11 | `magia` | Magia i Mikstury | 85 | - |
| 12 | `wioska` | Wioska i Handel | 60 | - |
| 13 | `ocean` | Glebiny | 70 | - |
| 14 | `ekwipunek` | Ekwipunek | 60 | - |
| 15 | `absurdy` | Absurdy i Sekrety | 100 | - |

## Narzedzia (Node.js)

```
node tools/generate.mjs     generuje JSON-y + ADVANCEMENTS.md, na koncu uruchamia walidacje
node tools/validate.mjs     sama walidacja plikow w data/
node tools/snapshot.mjs <dir>   odswieza tools/data/*.json z raportow generatora danych gry
```

- `tools/lib.mjs` - buildery triggerow i predykatow (kazde ID sprawdzane z rejestrami gry).
- `tools/cats/*.mjs` - dane osiagniec. Wiersz:
  `[id, tytul, opis, ikona, rodzic|null, ramka('t'|'g'|'c'), trigger, {xp, hidden}?]`
- `tools/data/registries.json` - zrzut rejestrow gry 26.3 (itemy, bloki, moby, biomy, struktury, receptury, loot tables, wlasciwosci blokow).
- `tools/data/vanilla-criteria.json` - kryteria wszystkich 126 vanillowych osiagniec (do wykrywania duplikatow trigger+cel).
- `docs/vanilla-advancements.txt` - ID wszystkich vanillowych osiagniec (z jara 26.3), `docs/vanilla-triggers.txt` - ich triggery.

Walidacja sprawdza m.in.: JSON.parse, unikalnosc ID, kolizje z vanilla (ID oraz identyczne kryteria),
poprawnosc rodzicow, istnienie itemow/blokow/mobow/biomow/struktur w rejestrach, ASCII w tytulach,
format `pack.mcmeta`.

## Instalacja

1. Skopiuj caly folder do `%APPDATA%\.minecraft\saves\<swiat>\datapacks\`
2. W swiecie wpisz `/reload`, potem `/datapack list`
3. Ekran osiagniec: klawisz **L**

## Testowanie

```
/advancement grant @s only mojpack:gornictwo/miedz_na_start
/advancement revoke @s only mojpack:gornictwo/miedz_na_start
/advancement grant @s through mojpack:gornictwo/root
```

## Format 26.3 - najwazniejsze

- `pack.mcmeta`: `min_format` / `max_format` = `[121, 0]`, bez `pack_format` i `supported_formats`.
- Foldery w liczbie pojedynczej: `advancement/`, `function/`, `recipe/`.
- Ikona `{"id": "minecraft:..."}`, predykat przedmiotu `{"items": "minecraft:..."}`.
- Predykaty encji: `{"type": "minecraft:entity_properties", "entity": "this", "predicate": {"minecraft:entity_type": "..."}}`.
- Tlo zakladki: `"background": "minecraft:block/deepslate"` (sciezka tekstury bez `textures/` i `.png`).

## Zasady

Szczegoly w **AGENTS.md**. Skrot: tytuly i opisy po polsku bez ogonkow, pliki bez BOM,
po kazdej partii walidacja + commit + push.
