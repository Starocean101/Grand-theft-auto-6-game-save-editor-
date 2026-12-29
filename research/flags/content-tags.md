# Content tags: the game's world switches

StarOcean101's PS5 saves, rewritten 29 December 2026 from the saves themselves (an earlier unpublished draft was lost). The editor's Switches tab shows these (look only).

## How it works

- Section ContentTags, `0x8496351d` (path `CodeSaveBlocks/27/$0x7a47cb05/$0x8496351d/$0x87fcfc4b`). Each entry has a tag code `$0x964561c1`, an expiry `$0xc4a17a2d` and `$0x75ccd129` (always 0 here). A tag in the list is on; a tag that is off is simply missing.
- The tag code is the plain joaat hash of its name. Most story tags follow `flow` + mission script name + `complete`.
- The expiry is game-clock seconds since 1970; 0 means no end.
- Across 7 different saves shown below there are 173 different tags.

Proof grades: **named** = the name hashes to the code and fits when the tag changed. **likely** = the hash matches but we have not seen the event match. **report** = someone else's finding, not tested by us.

## Named tags

Columns are saves in story order: 1 Chapter 1, early; 2 Chapter 1, 12 Aug (game date); 3 after Tourist Trap; 4 before Girls' Trip show; 5 after the show; 6 after Moses / Just a Scratch; 7 after Dumpster Lawyer part 2. `1` on, `T` on with a timer, `.` off.

| Code | Name | Grade | Saves |
|---|---|---|---|
| `dc64ef45` | `delightsvickidanceavailable` | named | `...T...` |
| `83504db4` | `flowbasejumpscompleted` | likely | `..11111` |
| `bdcf1f58` | `flowbillionairefuncomplete` | named | `.111111` |
| `fa118c2a` | `flowbillionairehouseattackcomplete` | named | `..11111` |
| `f09324e6` | `flowbillionairepickupcomplete` | named | `..11111` |
| `778aa491` | `flowbillionairepickupopen` | named | `.1.....` |
| `dfe68ce1` | `flowbillionairewheelchairescapecomplete` | named | `..11111` |
| `541ffca3` | `flowbriancarcollateralcomplete` | likely | `1111111` |
| `8c5f9fc8` | `flowbriancleanupcomplete` | likely | `.111111` |
| `070d18a9` | `flowbuckmetutorialcomplete` | named | `1111111` |
| `45bf8fc9` | `flowbullettimeunlocked` | named | `1111111` |
| `01612dbb` | `flowchapter1` | named | `11.....` |
| `b09393b7` | `flowchapter1complete` | named | `..11111` |
| `63f7f2eb` | `flowchapter2` | named | `..11111` |
| `b3156907` | `flowchapter2complete` | hash only, not in our saves | `.......` |
| `35c1167e` | `flowchapter3` | hash only, not in our saves | `.......` |
| `cc9b51b9` | `flowchapter3complete` | hash only, not in our saves | `.......` |
| `47b03a5c` | `flowchapter4` | hash only, not in our saves | `.......` |
| `009dfbed` | `flowchapter4complete` | hash only, not in our saves | `.......` |
| `98175b29` | `flowchapter5` | hash only, not in our saves | `.......` |
| `1d7dade3` | `flowdisablegiorgioofficeelevatoraccess` | named | `1111111` |
| `3e43a2e7` | `flowholloweartherstandactive` | named | `1111111` |
| `32f95632` | `flowhouserepairstarted` | likely | `1111111` |
| `5f86dcdf` | `flowintroairboatcomplete` | named | `.111111` |
| `a33185e6` | `flowintrobankaccountcomplete` | named | `1111111` |
| `d5ca3351` | `flowintroboatchasecomplete` | named | `1111111` |
| `17ea551d` | `flowintroplaneshepherdcomplete` | named | `1111111` |
| `89f544f8` | `flowintroprisonreleasecomplete` | named | `1111111` |
| `5e9c6225` | `flowintroprologuecomplete` | named | `1111111` |
| `827e616c` | `flowkeysbossshoprentcompleted` | likely | `1111111` |
| `cea793f5` | `flowkeysleft` | named | `..11111` |
| `bbfbe95a` | `flowkeyspickupgroceriescomplete` | likely | `11.....` |
| `3aa9d384` | `flowluciamovedin` | named | `11.....` |
| `e1c9ca2e` | `flowmechanicintrocompleted` | named | `.....11` |
| `2e8e0a97` | `flowmodshoptutorialcompleted` | named | `1111111` |
| `3ecdbd10` | `flowmotelgetclothescomplete` | named | `.....11` |
| `0b36cdee` | `flowmotelrentpaid` | named | `...1111` |
| `99dba517` | `flowmotelshoppinglistcomplete` | named | `...1111` |
| `c69b1aa7` | `flowmotelwakeupcomplete` | named | `..11111` |
| `207ca153` | `flowneighbourrentcomplete` | likely | `1111111` |
| `93f15254` | `flowpartnerjewelrycomplete` | named | `1111111` |
| `9086d055` | `flowradarstationcomplete` | named | `1111111` |
| `b580be59` | `flowsafehousekeys` | named | `11.....` |
| `f5ed0a5f` | `flowsafehousemotel` | named | `..11111` |
| `d93496ca` | `flowsafehousemovingfurniturecomplete` | named | `1111111` |
| `61f77822` | `jasonkeysdrywallfixed` | named | `1111111` |
| `99a53e04` | `jasonkeysdrywallpaint` | named | `1111111` |
| `d37423b2` | `jasonkeysrailfixed` | named | `1111111` |
| `5eb8f76b` | `jasonkeysrooffixed` | named | `1111111` |
| `c1c27783` | `jasonkeysstepfixed` | named | `1111111` |
| `aa9cdcda` | `keylentolockdownactive` | named | `..11111` |

## What we know about some of them

- `delightsvickidanceavailable` runs out 24 game hours after Girls' Trip. Turning it back on with a new expiry should bring the show back: **not tested in game**.
- `keylentolockdownactive`: reported to turn off at Meet the Heders in Chapter 3 (Save Garage issue #629). Removing it early is **not tested in game**.
- Burnt house (report, Save Garage issue #673): the house shows burnt if any of `flowchapter2` to `flowchapter5` or `flowchapter1complete` is on. Intact needs `292a4d8a` on and `flowbillionairepickupcomplete` off. The game puts the current chapter's tag back on load.
- `1e719335` turned off after we robbed the bowling alley, which fits it being the robbery tip.

## Trophy marks

Section `0x3000010d` (CodeSaveBlocks 20), list `0x348d4be2` `achievementssp`: 54 entries in the PS5 list's order without Platinum. The completed marks matched all six trophies StarOcean101 had earned. Mark 44 (Let's Go Bowling) turned on after the bowling robbery. For reading only: changing a mark is not known to award anything.

## Resetting a robbery location (worked on PS5)

Enterprises Data entry for the place (`compoundkoltbowlingalley` = `ab25ee93`): Status 50, `09dc9dac` 0, Engaged, Attacked, Robbed and Recovery times 0, Cooldown and Restock times one minute before the save's clock, `716d040c` 0, VisitMemory 0, and its CooldownGroups expiry 0. Changing only the timer was not enough.

## Update, 29 December: the game's own registry

- `data.rpf` holds a registry of **2,143** tags: code, a number and a group code. 172 of the 173 tags seen in our saves are in it (`99a53e04` isn't). The full list with groups is `data/switches.json`.
- Groups with a known name: Flow (story, 783), Enterprise (206), Ambient (171), Section (42), Bank heist (15), District (5), Gang, Power grid, Selection. 525 have no group.
- Seven more names for tags in our saves: `10d0811a` `flowbillionairefunopen`, `c2e0f641` `flowcaldespawned`, `3e7a251e` `flowmoteldrivetotownopen`, `543e347c` `flowmoteldrivetotowncomplete`, `4a9c014f` `flowbriancleanupaftermath`, `2249a5a0` `activitybasketballunlocked`, `56018c90` `metaldetectortutorialcomplete`. The first five also fit when they changed; the last two are hash and pattern only.
- 188 names in all. Most are `flow` + mission script + `complete`, `start`, `open` or `aftermath`, or `enterprise` + place + `active`. They are in `data/switches.json` with a grade: 1 = also seen to fit in our saves, 0 = the hash and the pattern match only. **Spoilers:** the file names later missions.
- `common.rpf` has the game's mission list in story order with chapters. Several missions have more than one entry, which is why Tourist Trap could show as not done: `BIL_PICK_DAY_TIME_START` is `bbbbebf6` and `BIL_PICK_NIGHT_TIME_START` is `c943252b`. Either one now counts.
- Read from StarOcean101's own console. No game files are in this repo.

## Unnamed tags at the time of the first list, seven of them named above

| Code | Saves | Code | Saves | Code | Saves |
|---|---|---|---|---|---|
| `00e2df9c` | `..11111` | `03ed73b2` | `.....11` | `046378ec` | `1111111` |
| `049efe2f` | `1111111` | `067a4517` | `1111111` | `0a70cf08` | `1111111` |
| `0b5a123e` | `...1111` | `0b89435e` | `1111111` | `0d1ee2d5` | `1111111` |
| `10192056` | `1111111` | `10d0811a` | `1......` | `157bc6eb` | `1111111` |
| `16394b32` | `1111111` | `17e96038` | `1111111` | `1a3457f0` | `1111111` |
| `1a37d5d8` | `..11111` | `1b7c6663` | `1111111` | `1d9da236` | `1111111` |
| `1dfa0a9c` | `T......` | `1e719335` | `...TTT.` | `2178d57b` | `.111111` |
| `2249a5a0` | `1111111` | `22d9b36f` | `1111111` | `23019bda` | `......1` |
| `242ced76` | `.111111` | `24c66840` | `1111111` | `261f71af` | `1111111` |
| `292a4d8a` | `1111111` | `2cbfe00d` | `1111111` | `2cd889c0` | `1......` |
| `2d32b93d` | `1111111` | `2e9496ec` | `1111111` | `38a2487a` | `1111111` |
| `38a366d5` | `1111111` | `3c7897b0` | `1111111` | `3e7a251e` | `..1....` |
| `3fd8f089` | `1111111` | `40520483` | `1111111` | `41052e0c` | `1111111` |
| `4263d3ec` | `...1111` | `45e14473` | `.....11` | `4a9c014f` | `.111111` |
| `4b77b5a2` | `1111111` | `4ff329d8` | `1111111` | `50163815` | `1111111` |
| `543e347c` | `...1111` | `56018c90` | `1111111` | `57d4ee5f` | `1111111` |
| `598568a8` | `1111111` | `5ec1253a` | `1111111` | `607e2bd8` | `1111111` |
| `6238899d` | `1111111` | `6371abc0` | `.TTTTT.` | `6438779e` | `1111111` |
| `646a0731` | `1111111` | `65feec98` | `1111111` | `680bc7d8` | `...1111` |
| `6a4404dd` | `1111111` | `6ba5e01a` | `1111111` | `6be4d4fb` | `1111111` |
| `6d955702` | `11.....` | `705c3c5b` | `...1111` | `724b2b39` | `......1` |
| `7951af53` | `1111111` | `79d41f89` | `.T.....` | `7ac21437` | `1111111` |
| `7ace88a6` | `1111111` | `7ad8aa66` | `1111111` | `7d0081db` | `...1111` |
| `7d9e5e2f` | `1111111` | `7eb9d72a` | `..11111` | `80653960` | `1......` |
| `80bbc092` | `...1111` | `84d9fb5e` | `1111111` | `860d7a94` | `.....11` |
| `8949e2aa` | `1111111` | `8ebfa702` | `11.....` | `8eea5213` | `1111111` |
| `8f48287f` | `1111111` | `9178b56a` | `1111111` | `959949ef` | `..11111` |
| `9686dc06` | `1111111` | `9b021706` | `1111111` | `9cdbe70c` | `.....TT` |
| `a1dc8626` | `1111111` | `a75ce0f1` | `1111111` | `af1d92ea` | `1111111` |
| `b5c6409e` | `1111111` | `b5fd433d` | `1111111` | `b73b54fc` | `1111111` |
| `b77ed1ae` | `1111111` | `b8b50b2f` | `1111111` | `ba77da31` | `..11111` |
| `be89ffd1` | `TTTTTT.` | `bf9b9e8c` | `1111111` | `c15b11d1` | `.....T.` |
| `c2e0f641` | `.1.....` | `c4306f33` | `1111111` | `c4c190e3` | `.TTTTT.` |
| `c590e887` | `1111111` | `c7dabc96` | `1111111` | `c80e4f67` | `..11111` |
| `cf312c73` | `1111111` | `d1181256` | `..11111` | `d294e01f` | `1111111` |
| `d5c82cb6` | `T......` | `d7aa82f8` | `1111111` | `d9f01863` | `1111111` |
| `da7127a6` | `1111111` | `dc478938` | `..11111` | `dcbe57fc` | `.....11` |
| `ddbe6cf5` | `...1111` | `de08a54d` | `1111111` | `e024119b` | `1111111` |
| `e0cd1902` | `1111111` | `e3880d1d` | `1111111` | `e3fa8c02` | `1111111` |
| `e740d589` | `...TTT.` | `eaea3f2b` | `..11111` | `eb6cb2cd` | `1111111` |
| `ecbd8eb2` | `1111111` | `ef083b18` | `1111111` | `f4e96663` | `1111111` |
| `f8026fb9` | `1111111` | `faa137ee` | `..111..` | `fce4d774` | `1111111` |
| `fde2161d` | `..1....` | `fdf05c5c` | `1111111` |  |  |
