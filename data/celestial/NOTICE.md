# Celestial data - provenance & license

The files in this folder are **vendored copies** of data from the
[D3-Celestial](https://github.com/ofrohn/d3-celestial) project by Olaf Frohn, except
`starnames.json` and `milkyway.webp` (see below) and `stars.6-8.json`, derived from D3-Celestial's `stars.8.json`
(see Modifications), used here only as a
data source for the Night Sky mode (star positions, constellation lines and deep sky objects). No code from that project
is used - only the GeoJSON data files below, read by this project's own renderer
(`js/render-nightsky.js`, `js/render-deepsky.js`, `js/render-search.js`).

## Files

| File | Content | Fetched from |
|---|---|---|
| `stars.6.json` | Stars down to 6th magnitude (naked-eye limit), 5,044 stars | [data/stars.6.json](https://github.com/ofrohn/d3-celestial/blob/master/data/stars.6.json) |
| `stars.6-8.json` | The stars fainter than `stars.6.json` down to magnitude 8.0, 36,367 stars, for the equipment's field of view | derived from [data/stars.8.json](https://github.com/ofrohn/d3-celestial/blob/master/data/stars.8.json), fetched 2026-11-05 (see Modifications) |
| `constellations.lines.json` | IAU constellation stick-figure lines | [data/constellations.lines.json](https://github.com/ofrohn/d3-celestial/blob/master/data/constellations.lines.json) |
| `constellations.json` | Constellation names (Latin, English, Czech and other languages) and label positions, read by the Planetarium search (`js/render-search.js`) | [data/constellations.json](https://github.com/ofrohn/d3-celestial/blob/master/data/constellations.json), fetched 2026-10-29 |
| `milkyway.webp` | The Milky Way's brightness over the whole sky | **Not from D3-Celestial**: derived from NASA's Deep Star Maps 2020 (see below) |
| `messier.json` | The 110 Messier objects | [data/messier.json](https://github.com/ofrohn/d3-celestial/blob/master/data/messier.json) |
| `dsos.bright.json` | Bright showpiece deep sky objects of the whole sky, selected by Olaf Frohn | [data/dsos.bright.json](https://github.com/ofrohn/d3-celestial/blob/master/data/dsos.bright.json) |
| `dsonames.json` | Common names of deep sky objects | [data/dsonames.json](https://github.com/ofrohn/d3-celestial/blob/master/data/dsonames.json) |
| `starnames.json` | Proper names of 154 bright stars by HIP number, for the Planetarium search (`js/render-search.js`) | **Not from D3-Celestial**: written for this project (see below) |
| `LICENSE` | D3-Celestial's own BSD-3-Clause license text | [LICENSE](https://github.com/ofrohn/d3-celestial/blob/master/LICENSE) |

Coordinates are `[RA, Dec]` in degrees, J2000 epoch, RA pre-converted from 0–24h to −180..180°
(D3-Celestial's own GeoJSON convention - see its [data format readme](https://github.com/ofrohn/d3-celestial/blob/master/data/readme.md)).

## License

D3-Celestial itself is released under the **BSD-3-Clause license** (full text in `LICENSE`,
this folder) - copyright Olaf Frohn. Redistribution requires only keeping that copyright notice
and disclaimer, which this folder does.

## Original data sources (per D3-Celestial's own readme)

D3-Celestial converted these from public astronomical catalogs, not its own original research:

- **Stars** (`stars.6.json`, `stars.6-8.json`): XHIP - Extended Hipparcos Compilation, Anderson E., Francis C.
  (2012), [VizieR V/137D](http://cdsarc.u-strasbg.fr/viz-bin/Cat?V/137D)
- **Constellation lines** (`constellations.lines.json`) and **names** (`constellations.json`): [IAU Constellation page](https://www.iau.org/public/themes/constellations/),
  name positions and some line modifications by Olaf Frohn
- **Messier objects** (`messier.json`): [Messier Objects with Data](http://messier.seds.org/data.html),
  H. Frommert / SEDS
- **Bright deep sky objects** (`dsos.bright.json`): "some of the brightest showpiece DSOs" of
  Olaf Frohn's own choosing (D3-Celestial readme, no further source given)
- **Deep sky object names** (`dsonames.json`): D3-Celestial, no separate source given

## `milkyway.webp` (NASA)

Made by `tools/milkyway-map.py` from `milkyway_2020_4k.exr`, the Milky Way layer of
[Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) by NASA's Scientific Visualization Studio,
downloaded 29 Dec 2026 from
[svs.gsfc.nasa.gov](https://svs.gsfc.nasa.gov/vis/a000000/a004800/a004851/milkyway_2020_4k.exr)
(36 MB, not part of this folder). NASA made the maps from the Hipparcos-2, Tycho-2 and Gaia DR2
star catalogues.

Changes: greyscale, single bright dots taken out, grain smoothed, a new brightness curve, scaled to
2048 × 1024, RA growing to the right from 0h, lossless WebP.

SHA-256: `0ab0d4ac4843c29894a00db152ba8fa7e53455bac959776874f07c23eadf578a`; source
`2eb802d6e68d170b410f766c7fec07f7518619f6b6708fdc81e9302d93e74fdb`.

**Credit:** NASA's Scientific Visualization Studio (Ernie Wright). NASA imagery is generally not
subject to copyright in the United States; NASA asks for acknowledgement as the source and that its
material not be used to imply endorsement (see
[NASA Images and Media Usage Guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/)).
The page states no separate license.

## `starnames.json` (this project's own)

Written for this project, not fetched: the proper names of bright stars as the IAU Working Group on
Star Names lists them, each keyed by its Hipparcos (HIP) number, in the format of D3-Celestial's own
`data/starnames.json` (`{"HIP": {"name": ...}}`), so that file could replace this one without any
change to the code. Checked against `stars.6.json`: every HIP number is there and its magnitude is
within 0.5 of the star's usual value (Rasalgethi, a variable, 0.7). The positions are not checked
separately. Mira is left out: as a variable it is missing from `stars.6.json`.

## Modifications

The data of the D3-Celestial JSON files is unchanged. `stars.6.json` is stored re-indented (one
key per line); minified it is byte-identical to the upstream file (656,721 bytes). The others are
the upstream files as fetched.

`stars.6-8.json` is made by this project's `tools/stars-deep.py` from D3-Celestial's
`data/stars.8.json` (41,411 stars, magnitude −1.44 to 8.00; its readme says 8.5, the file ends at
8.0). The 5,044 stars of `stars.6.json` are in it with the same values; the tool checks that and
keeps only the other 36,367 (magnitude 6.01 to 8.00), so the two files together are the whole
`stars.8.json` without overlap. Layout changed, values not: `{"fields": ["id", "mag", "bv", "ra",
"dec"], "stars": [[HIP, mag, B-V, RA, Dec], ...]}`, one star per line, sorted by Dec; B-V turned
from a string into a number (empty, 50 stars, into `null`). RA and Dec as upstream (degrees, J2000,
RA −180..180).

If any of these files is ever locally modified (e.g. filtered, trimmed, or corrected), that fact **must**
be recorded both here and as a note in this same section - describe what changed and why, so the
files never silently diverge from a state this notice still claims is "byte-identical to upstream".
