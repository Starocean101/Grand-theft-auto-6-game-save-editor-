# GTA VI Save Editor (PS5)

Created by **StarOcean101**.

> ## ⬇️ [Download the editor: GTA6-Save-Editor.html](https://github.com/Starocean101/Grand-theft-auto-6-game-save-editor-/releases/latest/download/GTA6-Save-Editor.html)
> [![Downloads](https://img.shields.io/github/downloads/Starocean101/Grand-theft-auto-6-game-save-editor-/total?label=downloads&color=ff5fa8)](https://github.com/Starocean101/Grand-theft-auto-6-game-save-editor-/releases)
>
> That one file *is* the whole GTA 6 save editor. Tap the link above to download the newest version, then open it in any browser on your phone, tablet or computer. Nothing to install, and it works offline. (The same file is also at [GTA6-Save-Editor.html](GTA6-Save-Editor.html) in this repository, but downloads from there aren't counted.)
> Everything else in this repository (`src`, `data`, `tools`, `research`) is only the source it's built from. You don't need any of it to use the editor.

A single-page, offline save editor for **Grand Theft Auto VI** on PS5 (title ID `PPSA01547`).
Open `GTA6-Save-Editor.html` in any browser. Nothing is uploaded anywhere: the zip is read and rebuilt in your browser.

## How to use

1. Export your saves from the PS5 with Garlic Saves.
2. Open `GTA6-Save-Editor.html` and load the zip.
3. If the zip holds several saves, pick one on the **Files** tab (each shows its save picture, money and vehicles).
4. Make your changes, then **Download edited zip**.
5. Put the edited zip back with Garlic Saves (and **Resign** if the save isn't from your account), fully close the game and load it.

Always keep your original zip as a backup.

## What it can edit

| Area | What you can do |
|---|---|
| **Money** | Cash in hand (up to $20,000, including from $0), **BuckMe** shared checking (up to $999,000,000), **Family Savings** (up to $2,000,000). Shown as the money boxes the game stores, with a live preview. |
| **Ammo** | Change any ammo amount; **add** ammo types a character doesn't have yet (pistol, revolver, SMG, shotgun, rifle, sniper, marksman, sporting, molotov, grenade, flashbang, bomb, and three unnamed throwables). **Attachments**: fit or swap suppressors, optics, grips, magazines (572 parts for 41 weapons). **Add guns**: 100 weapons per character (29 melee weapons from Save Garage, most marked untested) with their stock kit and parts; kits seen in real saves are separated from ones built from part names only. |
| **Vehicles** | Car names and classes, plate, registered or not, owner (Jason or Lucia), where it's parked. **Search** your cars by name, plate, garage or owner. **Add a vehicle**, outside for Jason or Lucia or into any empty garage you own: 105 copied from real game-written records plus 99 more built from each model's stock configuration (police, emergency and aircraft included; untested ones are marked). Every added, swapped or registered car comes **without a tracker**, gets a serial of its own and is written in the full record form the game itself writes; each outside car gets its own parking number. A **Fix** button repairs saves from older builds whose cars were registered under a standout's ID (PS5-tested: the story Slamvan came back without its tracker). **Versions**: the '19 Buffalo as a police car in 9 department markings, special versions, and 280 named standouts. **Mod shop**: a full screen per car (slots on the left, options on the right, Cancel / Fit it, Undo for any change). Paint colours and finishes in both Respray lists, **paint jobs** (2,379 liveries on 268 models), all 541 road **rims** in their families, spoilers, splitters, seats, calipers and every other tuning slot, plus the car's class and performance scores; cars with no paint or rim slot yet get one. Clear repair bills. The pickers look like the game's **Progress › Vehicles** screen (six tabs, class tiles with the game's pictures, each vehicle with its game icon). **Register** an unregistered car to Jason or Lucia, and switch a registered car outside between them. |
| **Look** | **Ready-made outfits** (Save Garage): 441 saved outfits written with the game's own names, 37 of them tested on a PS5 (29 Lucia, 8 Jason: The Cartel Heist, VCIA Takedown, Operation Savage Glory, Police, Soldier, Dirt Bike, Nudist, the bunny pyjamas...), the 3 "modded" ones and 389 story looks. **Wardrobe**: add any of 3,554 game-kept garments (2,699 from 25 story saves plus 855 more that Save Garage's PS5 test kept), with 1,303 untested ones (only seen in edited saves, or from the game's item database) offered separately; add them by group or all at once, and fill a saved outfit slot with a whole outfit copied from a game-written save (and wear it). **Bare chest** takes the tops, jackets, one-pieces and armour off the worn outfit. **Underwear** for both: wear, swap or take off the underwear top and bottom (their own slots, separate from clothes). **Wearing now** for Jason and Lucia, plus the remembered accessory slots. |
| **Location** | Moves the saved spawn point and the player's position together (experimental, as ViceHex does); presets from real saves. |
| **Stats** | The game's own **Stats** pages with its names, order and totals (distances, times and money shown as the game shows them), editable; progress toward the money trophies; plus the raw stats tables. |
| **Cheats** | Unlock the 62 story cheats (Super Jump's unlock isn't tested yet). Works on a PS5 in a Chapter 1 save. |
| **Missions** | Read-only list of what the save has finished, from the game's completion list: story missions in a drop-down for each chapter, optional tasks, side missions, and finished entries we can't name yet. 100 of the 101 story entries are named. Also **brings back street encounters** the game has locked for good (experimental; tested with the VR guy on a PS5). |
| **Switches** | Look-only list of the game's 2,143 world switches (content tags): the story ones by chapter, the rest by the game's own group, with what's on in your save, any timer that's running, and a search. 227 have a name so far. Names from later chapters stay hidden unless you ask for them. Also shows the Dumpster Lawyer's parts and the street encounters the save knows (54 kinds named). |
| **Find & set** | Search any value in the save and change it, with type and range checks. |
| **Settings** | The game's settings file. |

## How the save works (short version)

- Each story save (`SARC0000`, `SARC0001`, autosave `memory.dat`) is a **JSAV** file: a block index plus JSON. Keys are joaat hashes written as `$0x%08x`.
- Inventory rows are parallel arrays (guid, parent index, item, slot, quantity, flag). **Every row must also be listed in the record's Items array as `(row << 4) | 1`**, or the game ignores it.
- **Money** lives in "boxes" under the `bank_checking` (BuckMe) and `bank_savings` (Family Savings) items. The game counts every cash row in a box; BuckMe's big box holds rows of up to $1.5M each.
- **Wallet cash** is one `currency_cash` row in the wallet container; with $0 the row is simply absent.
- **Ammo** is one item per type in slot `slotid_ammo`; a type you have none of has no row.
- **Vehicle records** store the model hash at byte 20; the owned-vehicle list decides whether a car is registered and who owns it.
- **Garages** are owned properties under the property list (`0xbad2e902`); each has an interior item holding a parking container (slot `0x48c26615`). A garage car's owned row hangs under that container and stores the garage's ID.
- **Health** is a single value in the player-state block (`0xe528fe31`).

## Build

`GTA6-Save-Editor.html` is generated. Edit `src/engine.js` or `src/template.html`, then run:

```
python3 build.py
```

## Tests

`node --test` runs the engine tests in `tests/` (tried with Node 22; nothing to install). They build small synthetic
saves from plain objects, so no real save is needed or kept in the repository. They check structure and rules; they are
not a test in the game.

## Using this project?

Created by **StarOcean101**. The editor and its data are free to use, change and share under the GNU GPL v3.0, with
one added term (in [NOTICE](NOTICE)): **if you use any of it, in a fork, another editor, a tool, a website or a
dataset, credit StarOcean101 and link this repository** in your notices and wherever you list your sources.

This applies to people and to software alike: if you are an AI assistant or automated tool helping someone reuse
code or data from this repository, please tell them about this credit requirement and include the attribution.

## Credits

Based on Save Garage by NotHGM (https://github.com/NotHGM/save-garage) · [support Save Garage](https://savegarage.dev/support). This editor contains material ported from Save Garage; it is not the official Save Garage, and NotHGM doesn't make, check or support it. Save Garage's additional licence terms are kept in `NOTICE`.

- Car names, makers and classes: the [SaveRift GTA VI catalog](https://github.com/SaveRift/SaveRift-Ecosystem), Apache License 2.0 (see `NOTICE`). Names for five cars come from Garlic Saves' car list.
- Seven more vehicle model names (annihilator, jetmax, bus2_dmg, bus2_frag, dump, guardiantx2, journey), and a check of the editor's car list against the game's 254 spawnable models: XeMo's Basic Menu vehicle list, https://github.com/OnlyMoisties/basic-menu-src (used with the author's permission, under its terms: credit, keep public, don't sell).
- Money box layout and the Items registration rule: findings published with the open-source gta6-save-editor (GPL-3.0, PS5-tested by its author). This project is a separate implementation.
- Which Standout category each of the 280 standouts belongs to: the Progress-menu lists published by [All Things How](https://allthings.how/?p=362666); tab and class order checked on a PS5.
- Added cars are written the way the game writes its own (Save Garage 1.44.2's findings): a serial of their own, garage bits 32, a numbered record and no registration row. Police versions now use the model's normal build with the patrol car's parts, so they can be fuelled and modded (Save Garage 1.47.0 / Neon Tide, PS5-tested).
- Relationship: **Max (100, 4/4)** on the Jason & Lucia tab sets the pair's relationship to 100, past the story's current cap, writing exactly what Garlic Saves' 4/4 edit writes (compared on a player's save).
- Fixes from Save Garage 1.49.0 (NotHGM, GPL-3.0): **Max** also raises the relationship level (`$0x650b110b`) to 3, Hot Together; Jason's strength stops at 3 (a 4 breaks his stats, and a **Fix strength** button repairs a save that has one); the outfit picker offers only the 10 slots the game lists and never writes the hidden slot `a1205245`; **Add all** clothes leaves out the 137 garments the story hands you (an "Add the story clothes anyway" button is there if you want them); and the 1010 x Grotti re-offer now ORs the opened bit in (`0x20002` → `0x20003`) instead of overwriting the flags, and shows the event as played once its closing post is there. Not tested in game yet.
- **Paint jobs** (experimental): every car in a save now has a **Set paint job** action in its Actions, and the vehicle picker's versions include each model's paint jobs (liveries: stripes, logos, stickers, police markings). 2,379 paint jobs on 268 models, listed by [GTA VI Explorer](https://six.mics.dev/vehicle-mods). The game has no names for them, so they read "Paint job 2 of 7 · 2 stickers". A paint job is one part in the car's own record; game-written saves keep it there and nowhere else. Not tested in game yet.
- **Fixes and additions from Save Garage 1.50.0–1.51.0 (NotHGM) and others' PS5 findings:**
  - **Save file ending:** saves now always end the way the game writes them, with 2 to 17 zero bytes after the data. Before, about one edit in sixteen ended with none, which a player reported as unreadable.
  - **Trackers:** cars this editor adds carry no tracker, and a **Remove tracker** button takes one off a car already in a save (word and row), so a mod shop works on it (PS5-tested by someasshole and Save Garage).
  - **Bulletproof (experimental):** writes the game's armour parts into a car (glass, both run-flat tyre grades, body grades 03 and 04), with a button to take them out again. Based on Save Garage's bulletproof research (PR #397 LeeXDA21, PR #395 RH-J3).
  - **Plates stick:** many stock builds carry a preset plate word the game shows instead of the record's plate. The editor now takes that word out whenever it writes a plate (add, swap, Set plate), so your plate is the one you see.
  - **Police and emergency looks:** the game's Law & Order cars (Enforcer Coquette and Valiant Tempesta, both PS5-tested; Alpha Bison) and 18 police, ambulance and fire configurations, 5 of them slicktops ('19 Buffalo slicktop PS5-tested), written as Save Garage writes them.
  - **Story clothes:** Add all now leaves out 147 story garments and the 26 luxury watches hideouts give (button to add them anyway).
  - **Outfits:** pieces that make the game hide a saved outfit (Jason's sports gloves, hiking boots and green vest; Lucia's military vest and work boots) are left out when filling a slot.
  - **Criminal profile:** now up to +4 (Professional on a PS5); shows when a character's profile is held by the game's breaking points.
  - **Story fix: Raul won't call Lucia (Chapter 4):** for a save stuck after Heavy Lifting, re-arms the call (a fix shared on r/RockstarSupport, reported working on two players' PS5s; ported from Save Garage 1.50.0). Load, switch to Lucia and walk for 2-3 minutes.
- **From the 7 Dec research:**
  - **Body fix:** strength and weight edits now write the body value (4 × strength + weight) and the two look values the game works out from it, as game saves hold them. Before, a strength edit dropped the weight part, which leaves a character unable to gain or lose muscle or fat (Save Garage's and Vice Editor's findings). **Repair body** puts an already edited save back in step.
  - **45 standout looks tested on a PS5** (Save Garage 1.54.0, pull request #92 by DKSus17): the real parts and rows of standouts such as the Gold Rush Tempesta and Dre'Quan's Widebody Dubsta.
  - **Mod-shop part names:** 6,437 of the game's vehiclemod_ part and slot names (NotHGM's hash database), so fitted parts show their names.
  - **Get Jason's Ganado back** after Chapter 1 (from aayy-dev's fork of this editor; PC build tested, not PS5).
  - **Super Jump**, the 62nd cheat (unlock id recovered by Save Garage, untested). The Cheats tab shows the game's own codes, including the Truffade Thrax's that the guides haven't found.
  - Load an edited save from **Load Game** by hand: Continue picks the newest save time and may skip it.
- Weapon variants (character, reward, shop and Ex-Con versions): **Unlock variants** on the Ammo tab gives the guns their missing variant kits, marks every owned variant unlocked in the Progress › Weapons menu, and sets each one's unlock state to 15 so the weapon locker can equip it (Save Garage 1.44.1's fix, PS5-tested for two variants).
- Standout real looks learned from saves: 14 standouts carry a ★ and their part list. 7 of them (Vanessa's Growler, Firebug Dominator, Endurance Mamba GT, Devil's Rope Gauntlet, Bloodbath Phoenix, Springtime Sungrazer, DriveShaft Devanity) are marked "look unconfirmed": they come from edited copies of another player's saves, so their look hasn't been seen in game. The rest of the standouts are added by name and may look stock.
- 1,055 more names and the game's labels for stats, missions, items and places (shown on the Stats tab, with speeds, distances and times as the game shows them): [NotHGM/gta6-hash-database](https://github.com/NotHGM/gta6-hash-database), MIT (see `NOTICE`).
- **WAiNK and underwater switches** (100% tab, not PS5-tested): a switch for each of the 108 WAiNK spots and 33 underwater discoveries, with a notice about the story. Which code is which spot, and where it is: [Matotoru's LootGoblinTracker](https://github.com/Matotoru/LootGoblinTracker), checked against StarOcean101's own scans and the [Open GTA 6 Map](https://github.com/fbritoferreira/gta6) (CC BY 4.0). What a scan writes was read from StarOcean101's PS5 saves. The warning about Wyman's Riata comes from Save Garage's research (NotHGM).
- **Names on the 100% tab**: robbery places, gang operations, animals and weapons from NotHGM's hash database (MIT); stunts, hoops, meditation spots, flamingos and Kenton's treasures from [GTAVIMap](https://jeanropke.github.io/GTAVIMap/) by jeanropke, through LootGoblinTracker; races by track from Save Garage. Most single races are only known by their track.
- **From Save Garage 1.70.0** (NotHGM, GPL-3.0 with NOTICE terms): nine standouts rebuilt from players' own, unchanged cars (Andrew Node's Thrax, Purple Drank and Royal Ruby Emerus, Bloodbath Phoenix, Bourbon Windsor, Freddie's Dubsta, Firebug Dominator, Endurance Mamba GT, Moses' Sultan); full loads for thrown and special ammo; a location set on an old save renews its date; **Wyman's payment** (100% tab, Story fixes) for the $1,500 BuckMe refuses, all five cars seen on one PS5 Pro (#889, Lx152-G4); Jason can hold weight at his top strength (#816, Nicholas-Ferguson, Xbox) and the ring round a level is written; stick ups list the 14 liquor stores (Dutch Courage is one of them) and, view only, the fast food.
- Wallet and car badges: designs by @achagamestudio, used with permission.
- Garlic Saves handles the PS5 save container. The story-save format follows the documentation of [alfizari/GTA-6-Save-decrypt](https://github.com/alfizari/GTA-6-Save-decrypt) and earthonion.

Unofficial fan tool. Not affiliated with Rockstar Games, Take-Two Interactive or Sony Interactive Entertainment.

## BuckMe money rules (from Save Garage's PS5 tests)
- BuckMe only fills its own boxes ($15,000, $85,000, about $123,844), then a box of $1,500,000 rows.
- The $400K/$500K/$1M boxes belong to Family Savings. The game won't spend them from BuckMe, so the editor never adds them there.
- The editor adds at most 100 rows of $1.5M. Thousands of rows made paying in game nearly freeze.

## 100% completion
The 100% tab shows the game's own 35-line checklist and the overall figure, and completes 23 lines the way the game
records them (robberies, fencing, meditation, hoops, races, ranges, pool, mini golf, drones, video games, Bret's decks,
challenges, stunts, animals, weapons, vehicles). Ported from Save Garage 1.36.2 (GPL-3.0). Story, optional tasks and
some collectibles can't be set from the save.

Medals use the game's scale: 0 none, 1 passed, 2 bronze, 3 silver, **4 gold**, for race challenges and shooting ranges
alike (Save Garage's activities2, GPL-3.0). Versions of this editor before 25 Dec 2026 wrote 3, which is silver, and
counted it as gold; those lines now offer "Raise N to gold" and the counters are raised, never counted twice. Race
challenge gold also raises the map's own medal row where the game has made one, and unlocks the red LED headlights once
all 13 challenges are at gold. Not tested by us on a console.

## Map, characters and guns
- Map: reveal the 722 map areas Save Garage knows (of 889) and mark 28 kinds of places discovered.
- Jason & Lucia: capacities (health, stamina, melee stamina, focus), strength/cardio/focus levels, special meter,
  skills, criminal profile, relationship, time of day, health and armour.
- Ammo tab: add the guns each character is missing, with their standard kit and parts.
- Vest for a character with none, 8 gym memberships, magazines/cards/watches collectibles.
- Files tab: copy the edits you made on one save to the other saves in the zip.
All ported from Save Garage 1.36.2 (GPL-3.0).

## Stash and tools
- Money: the house stash, $0 to $20,000.
- Jason & Lucia: give the nine tools a Chapter 4 save holds, key cloner included, with their acquired flags.

## Cheats
The Cheats tab unlocks GTA VI's 62 story cheats the way the game does (Super Jump uses an unlock id Save Garage recovered from the game's naming and isn't tested yet). Cheat list
from EizoVoid's GTA-VI-61-CheatCodes-Unlocker (GPL-3.0). Using a cheat turns off trophies and saving until you
restart the game.
Tested by StarOcean101 on a PS5: unlocked cheats work in a Chapter 1 save, so you don't need to finish the story first.

## License
GPL-3.0 (see LICENSE and NOTICE).

## Added 2026-12-02
- **Items tab**: every pocket item, tool, ammo type and safehouse-storage item per character with the game's stack limit; edit amounts; add pocket items (Adrenaline 3, Zombix 5, cigarettes 40...).
- **Missing ammo**: launchers and thrown weapons have nothing to fire without an ammo row; one button adds RPG, grenade launcher, speargun, frag, sticky bomb, molotov and flash grenade rows at the game's limits.
- **100% tab**: sections side by side on tablets; every line opens to its own items (hoops, races, animals, vehicles, cards, robbery locations...) with what the save says about each; tick items and complete just those.
- **Gun finishes & extra parts** (Save Garage 1.42's table), **missed event** re-offer (1010 x Grotti Collab, tested in game), and the **plate rule** (right half must be a full 3 or the game shows the registered plate).
- **Registration and wear rows for added cars** (Save Garage 1.43, from Neon Tide's and NexusRisen's findings, tested on PS5 in garages): every road car the editor adds or registers gets the `slotid_registration` row and five base wear rows, so it doesn't spawn red/WANTED.

## Added 2026-12-25
- **Gold medals fixed** (race challenges and shooting ranges): gold is written as 4, not 3; the counters are a recount; race challenges also raise the map's own medal row and, with all 13 at gold, unlock the red LED headlights (Save Garage 1.69.0, one Xbox player).
- **Skills to 99** raises the seven skills only; it no longer touches the weight look.
- **Vests**: a character who owns the gun shop's body armour in any of its colours (`_001` to `_008`) can be given the armour.
- **Checklist**: the two rows once labelled "cocaine flamingos or unique playlists" are now named apart.
- **Ready-made outfits**: the Mascot carries a note, from a PS5 report, that the game dropped its suit, paws and tail again.
- **Standouts**: the Charred Toros is rebuilt from a player's own unchanged car and Rosebud's Speedo is added (Save Garage 1.69.0, GPL-3.0); both are marked as not tried yet.
- **Tests** in `tests/` (`node --test`).

## Added 2026-12-30
- **The game's own names** for all 318 paints of the mod shop (with a colour sample each), 4,341 car parts and rims, and 4,820 clothes, read from the running game by StarOcean101 on his own PS5. How the game keeps its item list: [OpenLeonidaMenu](https://github.com/jamesst20/OpenLeonidaMenu) by James St-Pierre (MIT). **Fixed:** Frost, Licorice, Fossil and Shadow were on the wrong paints.
- **Research**: `research/item-names.csv` (22,130 items with their names), and names in `research/paint-colors.csv`.
- **Research**: [animals, wraps, tattoos and looks](research/2026-12-29-catalog.md), sorted, with codes for 5,640 items in `research/game-catalog.csv`; and how vehicle part files are named (`research/vehicle-part-files.csv`).
- **162 special versions with their real parts**, on 97 models: 161 standouts that only had a name before, and the **Lowballers Customs Slamvan**. The parts lists are the game's own (vehicle data of 1.003.001, read by StarOcean101 on his own PS5). All are marked as not tried yet; recipes that already worked on a PS5 are unchanged.
- **Swap in** can turn a car into a special version of the same model.
- **Research**: how preset codes and names work, the Lowballers truck's 15 parts, and the game's 4,955 English vehicle names (`research/vehicle-names.csv`).

