# Empty save areas that could hold future content (DLC candidates)

11 December 2026. Compared:
- a public 100% completion save from NextGenUpdate. The three regional copies are byte-for-byte the same. It has 306 completion entries in the game's sorted order and story chapter 5. Read only; not in this repo.
- StarOcean101's Chapter 1 save (10 Dec).

Nothing in the save is labelled DLC. These are the areas that are still empty or unused even at 100%, so they're the places to watch when a patch or DLC lands. They could also be features that these two playthroughs simply never used. None of this is confirmed.

## Strongest candidates

### 1. Content pools (CodeSaveBlock `ContentPools`)

`contentPoolStates` is a list of pools keyed by hash. Each pool has a pool-unlock list (`0x9147ec30`) and a content-unlock list (`0xee18971a`): 64-bit `ContentId` plus an `unlock` hash.

| | Chapter 1 save | 100% save |
|---|---|---|
| Pools | 5, all empty | 18, 14 with entries |
| `1db1d389` | empty | **empty** |
| `49400941` | empty | **empty** |
| `5817eb3f` | empty | **empty** |
| `baa70621` | empty | **empty** |
| `84f50707` | empty | 1 pool unlock, 8 content unlocks |

The four pools in bold are present from Chapter 1 and untouched after finishing everything.

- The other 13 pools appear as the story goes.
- Content-unlock kinds seen: `c9640383`, `9d6d8fb4`, `5bf7f75e` and `8e75a817` (about 42–45 each), plus five rarer ones.

**Editing note:** `ContentId` is 64-bit. Read as a JavaScript number it loses precision, so this block must not be rewritten from parsed numbers.

### 2. Unlock pages 3 and 4

The game keeps unlocks in four blocks with `UnlockItemHashArray`, `UnlockItemPackedDataArray` and a `BlockIndex`:

| Block | BlockIndex | Contents |
|---|---|---|
| `6df5d2cf` | 0 | full |
| `7f587594` | 1 | full |
| `038b7dfc` | 2 | empty in both saves |
| `84ca8078` | 3 | empty in both saves |

### 3. Script block `c2789fda`

Eight lists, all empty in both saves:
- `cbb26d47`
- `c65fa695`
- `cf1a8ccb`
- `bda4cbea`
- `e850a1ee`
- `c407d042`
- `b2cf327c`
- `b620508a`

### 4. Script block `c99f0815`

`0xd1537274` holds `SourceContent` and `TargetContent`, both GUIDs and both all zeros in both saves. It looks like a content-transfer or carry-over slot.

## Smaller empty spots (both saves)

| Block | What's empty |
|---|---|
| `a9bfefa7` | `0xc6ebeaca` |
| `ScriptItemEffect` | `ItemEffectSaveData` |
| `Factions` | `Data.EntityHeat`, with `dataVersion` 0 |
| `PersistentDataStore` | `persistentData` lists `480e823e` and `e0e06c09` |
| `0xbc20f32c` | `DynamicLocationSaveData`: 5 fixed slots, 2 unused |
| `ScriptPartnerSwitcher` | its single slot is zero |

## Other things to watch

- **Format version:** `MasterVersion.saveVersion` is 15 in both. `labeledBuildVersion` is 930.047974 in the 100% save and 930.086975 in StarOcean101's. A DLC would likely bump `saveVersion` or add new blocks.
- **Block keys:** blocks are keyed by hash, so new content doesn't need a reserved slot.
- **Content tags:** `ContentTags.ActiveContentTags` has 117 tags in Chapter 1 and 527 at 100%. None are named yet, and only 4 have a non-zero flag. A new tag after an update is a likely sign of new content.
- **Key-value store:** the biggest general store, `0635cbd9` (Int/Float/Bool/String/... data with unique scopes, about 334 KB), could take new content without new structure.
- **Names:** these hashes were tried against common names (dlc, online, expansion, update, season, pack, content, pool and others, with common prefixes and suffixes) and none matched.

## How to use this

Compare a save written after a patch or DLC with the 100% save:
- Do the four empty pools or unlock pages 3 and 4 fill in?
- Do any new pools, tags or blocks appear?
- Does `c99f0815` get a non-zero GUID?
