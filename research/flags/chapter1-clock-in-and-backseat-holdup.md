# Chapter 1: "Clock In" and the backseat hold-up (carjacker) encounter

From two of StarOcean101's PS5 saves, 10 December 2026, compared with his previous save from 9 December. Not in the editor; recorded so they can be used later.

## Clock In (drive Lucia to the Key Lento Community Center)

Optional Chapter 1 relationship errand: Lucia asks for a ride to work in the morning and Jason drops her off at the Key Lento Community Center.

What changed in the save:

| Where | Key | Before → after | Notes |
|---|---|---|---|
| Ambient scheduler `0x749dffa7` / FamilyEngagement | `hangoutpartnerdrivetowork` (`7a1df6cc`) | attract 1, engage 0, exhaust 0 → 1, 1, 1 | the errand's own name |
| Ambient scheduler / FamilyCooldowns | `hangoutpartnerdrivetowork` | added, expiry `4294967295` (never) on variations 1 and 2 | used up for now |
| ScriptGameCompletion list `0x7ed0c5af` | `0xabd9a24f` | added, CompletionType 2 | probably this errand's completion entry |
| GlobalPersistentIntData | `0xeb13a875` | 9 → 10 | went 7 → 9 for the two house conversations (relationship note) |
| GlobalPersistentIntData | `0x3fe134d6` | 13 → 14 | went 12 → 13 for the photo |
| GlobalPersistentIntData | `0xe92b2dcf` | 5 → 6 | new this time |
| GlobalPersistentBoolData | `0x96cd1cba` | added, false | |
| ScriptFlow commands | `0x57d683f2` | removed (had ActivationCount 1) | finished trigger |

The relationship value `$0xab1347a3` stayed at 69 (the Chapter 1 script cap), as before. `0xeb13a875` and `0x3fe134d6` go up by one for every relationship interaction seen so far, so they look like interaction counters.

## Backseat hold-up (the "carjacker" / Collateral encounter)

A random encounter: a man in a suit gets into Jason's car with a gun, makes him drive and is dropped off. Guides call it the carjacker or the Collateral reference (also listed as "Forced Driver").

The game's name for it is **`backseatholdup`** (`d5258221`; name from ahmed605 via the NotHGM hash database).

| Where | Key | Change |
|---|---|---|
| Ambient scheduler / FamilyEngagement | `backseatholdup` | added: attract 1, engage 1, exhaust 1 |
| Ambient scheduler / FamilyCooldowns | `backseatholdup` | added: variations 1 and 2 never expire (`4294967295`), variation 0 expires after 3,260,001 |
| Ambient scheduler / CooldownGroups | `Interactive` (`efc483d2`) and `0x462c8bf3` | added, expiring 254,175 and 674,175 |

Nothing changed in the story flow, relationship values or the completion list. So the encounter is tracked only by the ambient-event scheduler. A never-expiring cooldown probably means it won't fire again for those variations. Clearing the `backseatholdup` rows might let it trigger again. Untested.

## The ambient scheduler block (`0x749dffa7`)

- **CooldownGroups:** two arrays, `Names` and `ExpireTimes`.
- **FamilyCooldowns:** parallel arrays `FamilyNames`, `ExpireTimes`, `VariationIndices` and `Categories`. There is one row per family and variation, and expiry `4294967295` means never.
- **FamilyEngagement:** parallel arrays `FamilyNames`, `AttractCounts`, `EngageCounts` and `ExhaustCounts`.
- **`0x948aee30`:** an int64 array.

Other named families seen:
- `ganginitiation`
- `switchscenech1safehousetv` and `switchscenech1safehousenap`
- `hangoutpartnerdrivetowork`

## Respray colours named in the same saves

The Slamvan was repainted between the two saves:

| Colour (menu: Purple → Fine Flake Glitter Flip) | Respray option | Position in the 250-colour list | The car record's 6 paint parts |
|---|---|---|---|
| Nocturnal | `fdcbf908` | 214 | `ee0cef10 cd08af46 c2106162 4743baec f1e9828f cf2bf0d9` |
| Berry | `e1637d9f` | 213 | `708f9750 78e052f7 6195724a 570a7a77 fc95a6c3 66f6011a` |

- The colour is also an inventory item, and the inventory entry changed from Nocturnal to Berry.
- The editor's repaint of the Nocturnal save to Berry gives exactly the record the game wrote.
- With Seafoam Gloss and Skydive Blue Gloss, 4 of the 250 colours are now named.
