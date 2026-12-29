# In-game phone photos: where the pictures are

StarOcean101, PS5, 29 December 2026 (one photo, game 01.003.001, PPSA38500). Answers our open question of 3 December.

Proof grades: **confirmed** = read in the file and it agrees with something else we can check. **likely** = one sign only. **open** = not known.

- **The save does not hold the pictures** (confirmed). It only lists photo ids: block `Photos`, list `photoIds`, two entries per photo with the same number and different tags (2065 / 1041 or 2066 / 1042). No image data is in the slots, the autosave, `Player` or `SettingsProfileSettings`. Moving a save to another console leaves the pictures behind.
- **Each photo is two separate files** (confirmed), named `GA` + the tag in hex + `_` + the photo id. 2066 is hex 812 and 1042 is hex 412, so the save's tags are the file names:

| File | Picture |
|---|---|
| `GA412_<id>` | wide, 960 x 536 (here: the square picture with blurred sides) |
| `GA812_<id>` | square, 536 x 536 |

- The program has the name `SAVEDATAGA`, which fits these files (likely). It also has `SAVEDATAPARC`; what that is for is open, but this photo's files did not use it.
- The tags 2065 / 1041 would be `GA811_` / `GA411_` (likely). Whether the last digit marks Jason or Lucia is open.
- **The folder the files sit in** will be added when known.

## Inside a file (confirmed on both)

The outer header is the same kind as a save's (`ASAV`, version 1), but the content is **not packed or scrambled**. All numbers are little-endian.

| Offset | What |
|---|---|
| `0x00` | `ASAV` |
| `0x14` | start of the content, 0x170 |
| `0x1c` | size of the whole file |
| `0x28` | `PHOTO` in 16-bit letters |
| `0x128` | the file's own name |
| `0x170` | size, then the places of the `JSON`, `TITL` and `DESC` parts |
| `0x180` | `JPEG`, room for the picture, its real size, then the picture (starts at 0x18c) |

The `JSON` part holds: `uid` (the photo id), `time` (the game's date and clock), `creat` (real time, seconds since 1970), `width`, `height`, `size` (bytes of the JPEG), `filtering` (1042 in the wide file, 0 in the square one), `sign`, `critical`. `TITL` and `DESC` were empty.

To get a picture out, copy `size` bytes from 0x18c.

**Open:** what `sign` is made from. It looks like a check on the picture, so a swapped picture may be refused. We have not tried one.
