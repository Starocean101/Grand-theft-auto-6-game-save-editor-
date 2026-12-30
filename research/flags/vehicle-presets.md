# Vehicle presets: codes to names, and the Lowballers Slamvan

29 December 2026, from the game's own data files and our saves.

Proof grades: **confirmed** = the name hashes to the code and the vehicle model agrees. **likely** = one sign only. **open** = not known.

## A preset's code is its name

The preset code of a one-off vehicle is the plain joaat hash of its name in lower case (confirmed). The usual form is `MODEL_KIND_PLACE_NAME_PRESET1`. The game data we read has 1,157 names of this form. **72 of the 281 presets in our editor** get a name this way, and in every one the model in the name is the model we already had.

The other presets have no code name yet.

**A one-off's shop name uses the same rule** (confirmed): the hash of `vehiclepreset_` + the preset's name is the code of its English name. All 49 we could compare give exactly the name the editor already had.

**Each preset is a full parts list** (confirmed), stored in the game's vehicle data. We read 3,602 of them, for 305 models. Against the 55 standout recipes the editor already had (nearly all proven on a PS5), 35 differ by 8 parts or fewer; most of the others were saved from players' own cars, so wear, dirt and later mods are the likely reason. The game never writes part `41c9fac3` ("completion status of preset") into a save. The base version of a car is the hash of its model + `_base_spec` (191 of 194 builds).

## The Lowballers Slamvan (the purple truck at Lowballers Customs)

- It is the normal `slamvan` (`2b7f9de3`) plus one style piece, `SLAMVAN_BRAND_LOWBALLERS` (`f8b2fcdb`) (confirmed in the game's list of vehicle looks).
- It is **not a preset** (confirmed): presets are complete parts lists, and this is a style piece laid over a car. A style piece's code must not go where a preset's code goes.
- The style sets **15 parts, each at 100%** (confirmed, read in the game's own vehicle data):

| Part type | Part |
|---|---|
| Exterior Props | `5eca4156` |
| Cargo | `8f0467fe` |
| Livery (the door logo) | `1ca0e8c8` |
| Manufacturer Paints (Nocturnal, `fdcbf908`) | `702cf171` |
| Manufacturer Trim Presets | `906e2096` |
| Paint type | `37a61856` |
| Rim Colourways | `da30a6e0` |
| Rims (`vehiclemod_rim_lowrider_032`) | `0cef1e25` |
| `1e262ed5` (no name found) | `7b67ef91` |
| Suspension | `6d067daf` |
| Spacing | `a904d169` |
| Engine | `af0083dc` |
| Dirt | `4dbcb422` |
| Arch Cover Respray | `78013cf5` |
| Window Tints | `2cf4cafc` |

- The style leaves every other part open. Our copy in the editor fills those from Grady's plain Slamvan, so small parts can differ from the parked truck. Not tried in game yet.
- The game says the shop's vehicles can't be stolen. The player tried many times without success.
- `slamvan3` is GTA Online's Slamvan Custom, not a GTA VI vehicle.

## Named presets

| Code | Name | In our editor |
|---|---|---|
| `5ddb8dea` | `AKANE_UNIQUE_KEYLENTO_COUSINCARLO_PRESET1` | Cousin Carlo's Akane |
| `993e3cb6` | `ASTRON_AMB_PINKYPINK_PRESET1` | Pink Licorice Astron |
| `513ad221` | `BISON900_UNIQUE_GRASSRIVERS_GATORSHACKTRUCK_PRESET1` | Gator Shack Bison |
| `4c1eb8ec` | `BOBCATXL_DISCOVERABLE_SOS_PRESET1` | Beach Candy Bobcat |
| `1ed9ab07` | `BOBCATXL_UNIQUE_CAPRI_FLAMINGO_PRESET1` | Flamingo Bobcat |
| `03149f19` | `BOXVILLE_UNIQUE_GRASSRIVERS_CHERRYPOPPER_PRESET1` | Cherry Popper Boxville |
| `cfa9a40d` | `BURRITO_EXCON_BUGSTARS_PRESET1` | Bugstars Burrito |
| `ab9fa91f` | `BURRITO_EXCON_SERA_CONSPIRACY_PRESET1` | Truther Burrito |
| `e3517767` | `CARACARA4X4_UNIQUE_AMBROSIA_ELECTIONS_PRESET1` | Old Glory Caracara |
| `a5f685c8` | `CHAVOSXS_UNIQUE_DIYDESIGNER_PRESET1` | DIY Chavos |
| `c08cd01e` | `CHINO_CMP_GUARDIA_BOATYARD_PRESET1` | Cherry Bomb Chino |
| `71fa6e48` | `COMETRETRO_UNIQUE_CAPRI_MUSICIAN_PRESET1` | Buttermilk Comet Retro |
| `9bf92beb` | `CYPHER_UNIQUE_BAYSIDE_ARTISTCAR_PRESET1` | Pop Art Cypher |
| `f0a6d024` | `DEVANITY_EXCON_FARMHOUSEGARAGE_PRESET1` | DriveShaft Devanity |
| `fcdd35e0` | `DEVANITY_UNIQUE_FLAMINGO_HOUSE_PRESET1` | Cotton Candy Devanity |
| `b1c9ab7c` | `DOMINATOR7_UNIQUE_ROCKRIDGE_BLACKWINDOWS_PRESET1` | Kinetic Dominator |
| `ec7e898f` | `DORADO_UNIQUE_AMBROSIA_ELECTION_PRESET1` | Allegiance Dorado |
| `0d410244` | `DUBSTA_UNIQUE_RIALTOISLANDS_RED_PRESET1` | Fatstaks Dubsta |
| `53aaedf4` | `ELEGY_UNIQUE_SB45_INTCON3_PRESET1` | Chameleon Elegy |
| `9cc2e20e` | `EMPEROR_UNIQUE_LOWRIDER_PRESET1` | Sunrise Emperor |
| `297ce0d3` | `FURIA_UNIQUE_RIALTOISLANDS_LEOPARD_PRESET1` | Big Cat Furia |
| `b5999686` | `FUTO_UNIQUE_MONSTER_PRESET1` | Monster Futo |
| `09695f4e` | `GANADO_EXCON_ORANGECAR_PRESET1` | Smush! Ganado |
| `0827cb1b` | `GAUNTLET4_EXCON_MASCOTMYSTERY_PRESET1` | Copperheads Gauntlet |
| `f6f782c9` | `GAUNTLET5_EXCON_SHIPPINGCONTAINER_PRESET1` | Bullion Gauntlet |
| `ca351ff3` | `GAUNTLET5_UNIQUE_AMBROSIA_BIGBLOCK_PRESET1` | Revenant Gauntlet |
| `d5a96ff8` | `GAUNTLET5_UNIQUE_GRAYSON_RUSTEDOUT_PRESET1` | DriveShaft Gauntlet |
| `f39a8e8f` | `GROWLER_UNIQUE_SOUTHBEACH_MIDLYF_PRESET1` | Hornet Growler |
| `b432af1a` | `HERMES_EXCON_SHIPPINGCONTAINER_PRESET1` | Cuban Hermes |
| `a57c3cc4` | `INFERNUS2_EXCON_RAREVEHICLES_PRESET1` | Gold Rope Infernus |
| `6733de34` | `JUBILEE_UNIQUE_LEAFLINKS_BRONZE_PRESET1` | Diamond Jubilee |
| `81836fd3` | `JUGULAR_EXCON_RAREVEHICLES_PRESET1` | Bloodless Jugular |
| `9a7e96f5` | `KAMACHO_CMP_CRIMINAL_WEAPONSEXPORT_PRESET1` | Gunrunner Kamacho |
| `e9eca56f` | `MANANA_CMP_M7_JUNKYARD_PRESET1` | Teniente Manana |
| `0b5a1449` | `MANANA_EXCON_SIDEWALKSHOOTING_PRESET1` | Cereza Manana |
| `38987adc` | `MARSHALL_EXCON_BEERCAR_PRESET1` | Beer Monster Marshall |
| `4e013ee0` | `MOBILITYSCOOTER_IE_MOBILITYSCOOTER_RACE_PRESET1` | Speedy Boomazoom |
| `20269d0b` | `MOBILITYSCOOTER_UNIQUE_CAMODRUNK_PRESET1` | Spec Ops Boomazoom |
| `71e3d1fc` | `MOBILITYSCOOTER_UNIQUE_LOWRIDER_PRESET1` | Lowrider Boomazoom |
| `184543ff` | `MOBILITYSCOOTER_UNIQUE_RETRO_PRESET1` | Yesteryear Boomazoom |
| `2858d6bf` | `PARAGON_UNIQUE_WANINGSANDS_BLACKANDGOLD_PRESET1` | Queen Bee Paragon |
| `69ac6a85` | `PARKLAND_EXCON_HALLOWEENHOUSE_PRESET1` | Ghosts Exposed Parkland |
| `06ec0aec` | `PICADOR_UNIQUE_FROGSWATER_PSYCHEDELIC_PRESET1` | Trippin' Picador |
| `b769cbe3` | `PICADOR_UNIQUE_LOWRIDER_PRESET1` | Seafoam Picador |
| `9406b65d` | `RANCHER_EXCON_APPLE_FARM_PRESET1` | Red Apple Orchard Rancher |
| `83122241` | `RANCHER_EXCON_PSYCHEDELIC_PRESET1` | Flower Powered Rancher |
| `fd180fc3` | `RANCHER_MUDCLUBRACES_PRESET3` | Mud Crasher Rancher |
| `f916eb7d` | `REBEL_AMBROSIARACES_PRESET2` | Trash Rebel |
| `e477c482` | `REBEL_EXCON_BUSTEDCHEATER_PRESET1` | Busted Cheater Rebel |
| `7b2b0a02` | `RECLAIMERCLASSIC_EXCON_GIANTFISH_PRESET1` | Finns Reclaimer |
| `1e64b305` | `SHIFTER_UNIQUE_KEYLENTO_SHRIMPANDSAVE_PRESET1` | Shrimp and Save Shifter |
| `bd3535d5` | `SLAMVAN_EXCON_RAREVEHICLES_PRESET1` | Grady's Slamvan |
| `bf9d1439` | `SPEEDO_CHAR_ROSEBUD_PRESET1` | Rosebud's Speedo |
| `e55b138e` | `STALLION_AMBROSIARACES_PRESET3` | Apocalypse Stallion |
| `c174e22c` | `STALLION_EXCON_PRISONTUNNEL_PRESET1` | Emancipator Stallion |
| `740083fa` | `SUNGRAZER_EXCON_BIGSUGARMYSTERY_PRESET1` | Holdout Sungrazer |
| `e39dd5a4` | `SUNGRAZER_UNIQUE_CAPRI_GREEN_PRESET1` | Springtime Sungrazer |
| `352265cc` | `TEMPESTA_UNIQUE_TEQUESTA_IRIDESCENTGREEN_PRESET1` | Mojito Tempesta |
| `6d630011` | `TULIP2_CMP_S4S_IMPORTGARAGE_PRESET01` | Pink Gin Tulip |
| `a442345e` | `VITELLO_AMB_EXOTIC_CARS_PRESET1` | Lipgloss Vitello |
| `77b61b90` | `WALTON_AMBROSIARACES_PRESET3` | Gravekeeper Walton |
| `4b445e4c` | `WALTON_EXCON_GIANTPEACHCAR_PRESET1` | Fruit Outlet Walton |
| `4acfe1df` | `WALTON_HAITIAN_TAPTAP_PRESET1` | Tap-Tap Walton |
| `14b94cea` | `WOODLAND_UNIQUE_KEYLENTO_HIPPY_PRESET1` | Flower Child Woodland |
| `aab63904` | `YOSEMITE_EXCON_RAREVEHICLES_PRESET1` | Mountain Yosemite |
| `4027cd57` | `YOSEMITE1500_UNIQUE_PORTGELLHORN_LIFTED_PRESET1` | Beer Nuts Yosemite |
| `481945fb` | `YOUGA2_EXCON_HIPPYNFTGUY_PRESET1` | Interdimensional Youga |
| `fdd4b4ad` | `YOUGA2_UNIQUE_WATSONBAY_CAMPOWNERVAN_PRESET1` | King of Swing Youga |
| `22fba983` | `YOUGAXL_AMB_FORTFLACCID_PRESET1` | Acid Youga |
| `20d6702f` | `YOUGAXL_UNIQUE_KEYLENTO_CUSTOMWRAP_PRESET1` | Tropic Dawn Youga |
| `178f37a4` | `YOUGAXL_UNIQUE_MILLPORT_STRIPPEDCAR_PRESET1` | DriveShaft Youga |
| `65806164` | `ZION2_UNIQUE_BELVILLE_PINK_PRESET1` | Glitterbomb APOC |
