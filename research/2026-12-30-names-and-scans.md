# Names, scans and the Dumpster Lawyer (30 December 2026)

From StarOcean101's PS5 saves and two finished-story saves of other players. **Seen** = it changed in a save the game wrote. **Likely** = the code matches the name exactly, but we have not seen it change with the event. Nothing here was loaded on a PS5 as an edit yet.

## WAiNK scans

- Seen: every spot is one entry in the unique collectibles table (`e4fcc5fa` / `bc515b02`): 0 is not scanned, 5 is scanned, with the time. All 108 codes are in every story save we checked.
- Seen: a real scan (Badger R&D Tower) also raised the WAiNK line by 1% and left the collectibles count alone.
- Likely: map category `a452f0bf` has 122 markers: 35 curiosities, 31 landmarks, 23 sculptures and 33 underwater discoveries. Three real scans set markers 4, 39 and 90. The landmarks are one off from the numbering, so the order is not proven and the editor does not write it.
- The story block Save Garage reported came from Wyman's '70 Riata wrecks, which are not WAiNK spots.
- Which code is which spot: Matotoru's LootGoblinTracker, checked against our own scans.

## Dumpster Lawyer (`dumpsterped`, `3a4319f1`)

- Look only in the editor, by StarOcean101's choice: he is on the Switches tab and is not offered to bring back.
- Seen: his progress is not a world switch. It sits in Cooldowns `749dffa7`: FamilyCooldowns records with a variation (`2db5fcdb`) and an end (`3fe7456c`), and how often he was met (FamilyEngagement `4355c489`, `da3b659a`).
- Seen: variation 0 is in every save since Chapter 1. Variation 2 came with hiding in the dumpster (save of 22 December). Variation 1 is not in our saves; it is the cigarette by elimination (AnthonyDB90's report, Xbox).
- His gun is the unlock `9e7557a0` (Dumpster K17 MCD), 15 when unlocked.
- Report (jabi825, PS5, through Save Garage 1.70.0): he also needs three used-up spawn points taken out of `948aee30` to come back. Our saves hold two of them.
- `6d6dd0ed` matches `dumpsterkillcompleted`, but that can be chance. Not used.
- Another lawyer is in the story: `flowmoneymeetlawyercomplete` (Lawyer Up) and `flowbillionairevisitlawyercomplete`.

## World switches: 39 more names

Found by combining words from the game's own names. All are likely unless the first column says our saves have it on.

| Code | Name | On in our saves | On in a finished story |
|---|---|---|---|
| `705c3c5b` | `flowmoteldeliverrentcomplete` | yes | yes |
| `7eb9d72a` | `flowincapacitationtutorialcompleted` | yes | yes |
| `9086bff6` | `flowmotelrecoverrentcomplete` |  | yes |
| `6f2bd4d7` | `flowmotelgetguncompleted` |  | yes |
| `4dd01471` | `flowmotelhaircutcomplete` |  | yes |
| `a55312b1` | `flowmotelcheckcomplete` |  | yes |
| `90a7cd0b` | `flowmotelmudclubopen` |  |  |
| `48e226ad` | `flowmotelmudclubcomplete` |  |  |
| `412d4a54` | `flowmotelmudclubcompleted` |  | yes |
| `324b81e7` | `flowantiquerecovercomplete` |  | yes |
| `ca077eeb` | `flowantiquegivecomplete` |  | yes |
| `eda1e48e` | `flowrobberkilldrivercomplete` |  | yes |
| `77cb958c` | `flowclubstealcarcomplete` |  | yes |
| `00a07adc` | `flowmoneymeetlawyercomplete` |  | yes |
| `c61c4f01` | `flowbankheistsetupopen` |  |  |
| `92f23978` | `flowairportheisttrainingmontagecomplete` |  | yes |
| `7b741bbb` | `flowbillionairemeetbosscomplete` |  | yes |
| `887afa04` | `flowbillionairevisitlawyercomplete` |  | yes |
| `42629361` | `flowhuntingtutorialcompleted` |  | yes |
| `62ea4a5a` | `flowmlmwarehousecomplete` |  | yes |
| `845e48de` | `flowdealersummonunlocked` |  | yes |
| `8d039253` | `flowcubansummonunlocked` |  | yes |
| `aa156cbb` | `flowaddictfenceunlocked` |  | yes |
| `d4075cd0` | `flowshowroomrewardcomplete` |  | yes |
| `e1a07365` | `flowstuntpromoterplanecompleted` |  | yes |
| `d2049ce9` | `flowallstuntscompleted` |  | yes |
| `b3058a57` | `partneravailable` |  | yes |
| `70ea99f8` | `finalchapterbikerbaractive` |  |  |
| `50163815` | `enterpriserangecollectableactive` | yes | yes |
| `d9b5250d` | `enterprisekoltandassociatesdocksactive` |  |  |
| `aa6f3cd2` | `enterprisesan4sandrughouseactive` |  |  |
| `2ce92863` | `enterprisesan4sanrecordingstudioactive` |  |  |
| `04ca0854` | `enterprisesan4santowerblockactive` |  |  |
| `0ab23b32` | `enterprisegunrangeactive` |  |  |
| `68b77783` | `enterprisetrailerparklockupactive` |  |  |
| `6fcc4e1b` | `enterprisekingfisherhotelactive` |  |  |
| `75fec154` | `enterprisehiddenhutactive` |  |  |
| `8153c839` | `enterprisedrugtraileractive` |  |  |
| `d0449107` | `enterpriselargewarehouseactive` |  |  |

## Street encounters: 34 more names

Codes in Cooldowns `749dffa7`. Most names come from ahmed605's lists in NotHGM's hash database; `clothesshopping`, `trunkcollision` and `abandonedcar` are our own.

| Code | Script | In words |
|---|---|---|
| `985e94e6` | `finalchapterwindowtoss` | Final Chapter window toss |
| `7e32d3bd` | `vehicleinfluencer` | Car influencer |
| `536326ca` | `passedouthungover` | Passed out and hungover |
| `80b1dd74` | `swatraidgarage` | SWAT garage raid |
| `ad50a293` | `motelmanagercomplaint` | Motel manager's complaint |
| `bd8809a2` | `gangescape` | Gang escape |
| `b0aa0dac` | `stalkedhiker` | Stalked hiker |
| `448db034` | `duitractor` | Drunk tractor driver |
| `7a8ee38d` | `smashandgrab` | Smash and grab |
| `5a02b3c4` | `roguedeputydrummer` | Rogue deputy and the drummer |
| `2ad783bd` | `seniorvigilante` | Senior vigilante |
| `1bd90394` | `flashrobbery` | Flash robbery |
| `2687e54e` | `freewaychase` | Freeway chase |
| `de679878` | `freewayprotest` | Freeway protest (polar bear) |
| `d72b258a` | `overpassidiots` | Overpass idiots |
| `ca6d261c` | `criminalfail` | Failed criminals |
| `e5b42696` | `couchloader` | Couch on the car |
| `d9d7f78e` | `touristphoto` | Tourist photo |
| `21e8b892` | `dealershiptheft` | Dealership theft |
| `84386a09` | `atmrobbery` | ATM robbery |
| `79996b4f` | `saharadelivery` | Sahara delivery |
| `e0a21f1f` | `feralpethouse` | Feral pet house |
| `a84e304a` | `m7torturewarehouse` | M7 torture warehouse |
| `2daa3de8` | `nighttimeunloading` | Unloading at night |
| `aa9685bb` | `dogthief` | Dog thief |
| `0784d728` | `farmhouseemergency` | Farmhouse emergency |
| `8d822471` | `huntingaccident` | Hunting accident |
| `de580022` | `gasfillupconfrontation` | Gas station confrontation |
| `daa797d0` | `prisonacquaintance` | Prison acquaintance |
| `c7f64ce1` | `circlesofhellhouse` | Circles of hell house |
| `12f3691c` | `clothesshopping` | Clothes shopping |
| `44167144` | `trunkcollision` | Trunk collision |
| `5dd52079` | `abandonedcar` | Abandoned car |
| `ab5ca883` | `escapetime` | Escape |
