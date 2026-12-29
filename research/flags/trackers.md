# Vehicle trackers

29 December 2026. Read from the program and the game data, plus one game test. The point of this page is to separate what is proven from what is repeated online.

Proof grades: **confirmed** = the name hashes to the code. **tested** = seen in game on a PS5. **program** = read in the program's code, not tested in game. **not found** = we looked and it isn't there.

| Code | Name | Garage check |
|---|---|---|
| `8c570222` | `tracker` (the slot itself, confirmed) | |
| `8bc8be8d` | `basic_tracker` (confirmed) | passes (program) |
| `3a402c7e` | the standard tracker (name not matched; `standard_tracker` does not hash to it) | passes (program) |
| `bcd8a25f` | `advanced_tracker` (confirmed) | refused, reason 6 (program) |
| `2147f71c` | `advanced_tracker_alarm` (confirmed) | refused, reason 11 (program) |
| `6cfddd3e` | `military_tracker` (confirmed) | refused, reason 11 (program) |
| `499debec` | `aircraft_tracker` (confirmed) | not looked at |

- The garage check has about ten different answers, and also a list of blocked models. So a tracker is only one of the reasons a garage can refuse a vehicle (program).
- A Rhino tank added to a save **got `military_tracker` from the game itself** once it was spawned (tested).
- Driving that tank for about 15 minutes with the red tracker, past one police car, gave **no stars** (tested once; one drive is not proof that it never happens).
- The "no-mod" code `c8e7bed4` that is passed around is **not found** in the program.
