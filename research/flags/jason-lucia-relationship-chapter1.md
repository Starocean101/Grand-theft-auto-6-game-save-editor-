# Jason and Lucia relationship: Chapter 1 dialogue at Jason's house

StarOcean101's PS5, 9 Dec 2026. Two game-written saves of the same playthrough (Chapter 1), before and after three
small interactions at Jason's house: two conversations and examining a photo. Both raise the Jason and Lucia
relationship in game. Other play happened between the saves (a mod shop visit, driving, clothes), so the lists below
are the candidates, not proven one-to-one. The editor doesn't use any of this.

## Most likely the interactions

ScriptContentPersistent, GlobalPersistentIntData (keyed by hash, value is a count):

| Key | Before | After | Reading |
|---|---|---|---|
| `0xeb13a875` | 7 | 9 | +2: matches the two conversations |
| `0x3fe134d6` | 12 | 13 | +1: matches examining the photo |

ScriptTemperament, TemperamentRelationshipSaveData:

| Field | Before | After | Reading |
|---|---|---|---|
| `0xb0c6c66b` | 0 | 32 | went up with the interactions; maybe relationship points gained since the last level |
| `0x56319ff1` | 75179 | 78460 | a time stamp (moves with play) |
| `0xb4761ce7` | 1444760 | 846792 | a timer counting down (cooldown) |

PlayerCharacter relationship (`$0xab1347a3`) stayed at **69**, the save's relationshipScriptCap (`$0x41319109`, 69),
with relationshipLevel 2 and relationshipScriptLowerCap 22. So in Chapter 1 the story caps the relationship value;
the interactions are counted elsewhere (above) while the value sits at the cap.

## Story flow in the same window (ScriptFlow)

- FlowStateSaveData: version `$0x53149a19` 4099 -> 4101, `$0x35500787` false -> true, `$0x0b7eba0f` 0 -> 4101.
- Flow node finished (moved from the commands to FlowNodeSaveData): `0x57f26a23`.
- Commands finished and removed: `0x9bbabe04`, `0xa0487fee`.
- Commands started: `0x0ad22187`, `0x726c3741`.
- Command `0xb163677a`: TriggeredResults 0 -> 4.

None of these hashes have a known name yet.

## Label

Jason and Lucia relationship, Chapter 1 dialogue.
