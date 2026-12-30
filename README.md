# Solargraphy Viewer

*Where captured light becomes science.*

A solargraph is a photograph of the sky exposed for months at a time. The camera is a can with a pinhole instead of a lens and a sheet of photographic paper curved around the inside; day after day, the Sun burns its own arc into the paper.

**Solargraphy Viewer reads that image back as data.** It reconstructs the coordinate system hidden in the scan and assigns azimuth, elevation, day of year and solar time to every pixel - then lets you explore the same scene as a 3D model of the can, a year-long sun chart, a sky dome, or a comparison against measured sunshine data. A separate mode simulates real solar eclipses from published astronomical elements, and another shows the real night sky with the author's own astrophotographs placed on it.

**See it live! Check out Solargraphy Viewer at [zackjiri.github.io/solargraph](https://zackjiri.github.io/solargraph/).**

---

## ☀️ Reading a solargraph

Every arc on the paper is one day of exposure.

- **Height** - how high the Sun climbed. The top arc is the summer solstice, the bottom one the winter solstice.
- **Breaks and gaps** - clouds. A solid trace is a clear day; a dotted one is a day of passing weather.
- **Horizontal position** - the direction the Sun was in, wrapped around the inside of the can.

An exposure usually runs from one solstice to the next, so a finished solargraph holds half a year of sky and weather in a single frame.

---

## 🔬 How it works

Everything below runs in the browser, in plain JavaScript - no server, no build step, no dependencies.

### The projection: from sky to paper

The paper lies against the inside wall of a cylinder, so the geometry can be derived exactly instead of fitted. With the pinhole sitting *on* a circle of radius `R`, a ray arriving at azimuth `β` and elevation `θ` lands at:

```
x = 2R · β                  (β in radians)
y = 2R · cos β · tan θ
```

> The horizontal axis is **linear** in azimuth: a ray entering at angle β strikes the far wall at central angle 2β. The vertical axis is ordinary perspective - the wall is closer to the pinhole off to the sides, hence the `cos β` factor. That cosine is exactly what makes the sun arcs on a real scan sag towards the middle of the frame.

### Calibration: how the can actually stood

No can is perfectly aimed, level and upright, so six parameters describe the real setup: **Scan width**, **Radius**, **Horizon** (the pinhole's height on the paper) and **Yaw / Pitch / Roll**.

Yaw, pitch and roll are applied as full 3D rotation matrices in world coordinates, not small-angle approximations - which matters, because each deforms the horizon in its own recognisable way:

- **Pitch** bends the horizon into a `−cos β` curve: it dips most towards the centre of the frame, least to the east and west.
- **Roll** warps it sinusoidally, `≈ R · sin(2β) · ρ`: no change due south or north, maximum to the east and west.

That signature is what makes hand calibration tractable. You drag the sliders until the projected grid sits on the arcs in the photo, and the shape of the mismatch tells you which axis is still off.

If someone turned or dented the can during the exposure, its preset carries a second calibration from that date (`changes`). Every day's path is drawn with the calibration valid on that day, a dashed line marks the change on the photo and in the Sun Graph, and a period switch in Calibration picks the one the sliders edit. The cursor reads each pixel with the calibration whose days pass through it, and the jump between the paths before and after the change belongs to no day.

When a can was taken down or handled before it was found, the image's metadata names those days (`unexposed`), and the Analyzer shades them pink between their two sun paths on the photo and hatches them in the Sun Graph.

### Where the Sun was

Arc geometry comes from standard spherical astronomy - latitude φ, declination δ, hour angle H:

```
sin(el) = sin φ · sin δ + cos φ · cos δ · cos H
cos(az) = (sin δ − sin φ · sin el) / (cos φ · cos el)
```

Declination is where most simple sun calculators cut a corner. The textbook formula `δ = 23.45° · sin(360/365 · (d − 81))` assumes Earth travels a circle at constant speed. It doesn't: the orbit is an ellipse (e ≈ 0.0167), and by Kepler's second law Earth moves faster near perihelion in early January and slower near aphelion in July.

Solargraphy Viewer takes the Sun from the solar series in Meeus's *Astronomical Algorithms* (ch. 25) for the real calendar date, accurate to about 0.01°. It is the same Sun in every part of the app: sunrise, sunset and every twilight boundary come from one shared computation, so the Analyzer, the Sun Graph and Night Sky agree to the second for the same day and place. The year comes from the exposure dates of a Gallery image, or from the Year field under the custom date in the Analyzer. Dates before 15 October 1582 are in the Julian calendar, and ΔT (the drift of Earth's rotation) follows NASA's Espenak-Meeus polynomials, so historical events such as the total eclipse over Bohemia on 7 June 1415 land where they belong.

Southern-hemisphere paths are mirrored by flipping the **sign of the declination**, rather than by the common shortcut of shifting the date half a year. It is an exact identity - `sunPosition(H, δ, φ) ≡ sunPosition(H, −δ, −φ)` - so the southern sky is reconstructed as accurately as the northern one.

### Solar time vs. the time on your watch

The model natively runs in **apparent solar time**, where noon is by definition the moment the Sun crosses the meridian. Two corrections turn that into a civil reading, and you can display either:

- **Equation of time** - up to ±16 minutes over the year, from the same orbital eccentricity and axial tilt as above (Meeus 28.3, from the same solar series).
- **Longitude offset** - 4 minutes for every degree between your location and its time zone's reference meridian.

Both affect labels only, never the geometry - with one deliberate exception. In the Sun Graph the whole chart is re-projected into the chosen convention, which is why solar noon there becomes a wavy line rather than a flat one at 12:00. Same physical event, different clock.

### Refraction, sunrise and sunset

The pinhole records the Sun where it *appears*, lifted by the atmosphere, so the model draws apparent positions too: atmospheric refraction (Saemundsson's formula) raises the Sun by ~0.57° at the horizon, ~0.1° at 10° and next to nothing above 15°.

Sunrise and sunset follow the almanac standard: the upper limb touching the horizon, with refraction. The Sun's centre is then 0.84° below the geometric horizon, so the day is a few minutes longer than a geometric one, and polar day begins a little south of the Arctic Circle (65.7°) while polar night begins a little north of it (67.4°). The times agree with USNO to within the minute they are published in.

### What the model includes and leaves out

| Effect | Modeled | Magnitude |
|---|---|---|
| Atmospheric refraction | yes | ~0.57° at the horizon, ~0.1° at 10°, ~0 above 15° |
| Declination and equation of time (Meeus) | yes | ~0.01°, ~1 s |
| Finite solar disc | no (in the arcs) | ~0.5° - traces are bands, not lines |
| Sun's motion within a day | no (in the arcs) | ±0.1° morning and evening near the equinoxes |
| Parallax, nutation | no | < 0.01° |

The two *in the arcs* entries come from drawing each day as one line at the day's noon declination; sunrise and sunset themselves are computed for the moment they happen. In practice all of these are smaller than the calibration error itself: the paper never lies perfectly against the wall, and the can's radius and orientation are only known so well.

---

## ✨ What's in the app

🖼 **Gallery** - an archive of solargraph series with stored calibrations, grouped by Generation (one exposure cycle, solstice to solstice) and Image, in Raw scan / Enhanced / Split screen views. The ‹ › arrows (or ← →) step through every photo, and the ⓘ button shows its metadata: who made it and the story of a can that was turned, dented or taken down.

🎛 **Analyzer** - load any scan and calibrate it by hand. The Gallery's photo bar works here too, showing the Enhanced scan, the Raw scan or the real scene. Overlays include the Az/Alt grid, horizon, the solstice and equinox paths on the real day of each event, a movable custom-date path, and the analemma: the slender figure-eight the Sun draws over a year if you mark where it stands at the same clock time every day. Its width is the equation of time, its height the changing declination - the same two quantities the model computes everywhere else, drawn as one curve.

🥫 **3D Model** - the can and its orientation in space, with a full-screen theater mode and a sunlight animation that walks the Sun across a chosen day, showing when its image actually falls on the paper and when it misses.

📈 **Sun Graph** - the whole year in one chart: daylight and the civil, nautical and astronomical twilight (−6 / −12 / −18°), either as the times each phase starts and ends or as their lengths stacked into a 100 % chart of the day. Overlaid with the exposure interval and the times the Sun reached the paper or only the pinhole, which the length view adds up per day; 29 February appears only when the exposure contains it, and lines mark the exact moments of the equinoxes and solstices.

🌌 **Sky Dome** - the same sun paths in true compass projections: a Sky Map, an azimuth-elevation planetarium chart (its sky coloured by the Sun's height as in Night Sky, from day through the twilight glow and the Belt of Venus to night), an orbiting 3D view, and an experimental warp of the calibrated photo onto the dome itself. While the photo is shown on the dome, **Show flat** opens it straightened into a cylindrical panorama with the current calibration: azimuth across, the horizon level and vertical edges upright.

🌦 **CHMI weather data** - measured sunshine duration or air temperature from the nearest Czech Hydrometeorological Institute station, in 10-minute resolution. It colours the sun path directly on the photo, or covers the whole exposure period at once (leaving the jump at a calibration change empty), and appears in the Sun Graph too - so the modelled clear-sky day can be held against what the weather actually did.

🌑 **Eclipse mode** - every solar and lunar eclipse from 2000 to 2030 (141 events, plus the solar eclipse of 1999 Aug 11), seen from the Location.

- **Solar** - computed from NASA's **Besselian elements** with the standard reduction for any observer (Meeus ch. 54: WGS84 flattening, ΔT, topocentric parallax). Greatest Eclipse points agree with NASA to within ~100 m, and five events are checked against the author's photographs. Contacts and magnitudes are geometric, as in the published figures; the Sun and the Moon are drawn at their refracted heights, flattened near the horizon, and `Moon disc` can hide the Moon to leave only the bite out of the Sun. The globe button maps the event on the Earth: the central path with its width and duration, lines of greatest magnitude and the edge of visibility (precomputed by `tools/eclipse-map.js`), finer as you zoom in; a click on the map moves the Location there.

- **Lunar** - from NASA's contact times and shadow radii: the Moon from the Night Sky model with its texture, libration and tilt, Earth's umbra and penumbra over it, the copper of totality brightening towards the umbra's edge, the contacts P1 to P4 with the Moon's altitude, and a map of where the Moon is up.

- **Catalog** - only the eclipses visible from the Location, between the years of a From/To slider (the current year ± 5 by default). The Sun and Moon tiles show or hide each kind, the picture tile keeps the events with a photo gallery, and the type filter uses the type seen from the Location, or the catalog type with Greatest Eclipse; penumbral eclipses stay out until switched on.

- **Sky modes** - `PLANETARIUM`, `SKY MAP` and `PANORAMA` put every filtered eclipse on one sky as a band along the Sun's or the Moon's path, with the eclipsed disc at the deepest moment seen; a click opens that eclipse, and the round button turns the Sky Map by 90°. `tools/eclipse-import.py` writes the event files from NASA's pages.

🌠 **Night Sky mode** - the real sky for any place, date and time: 5,044 stars down to magnitude 6 (and 36,367 more down to 8 where they are needed), the 88 IAU constellations, the Milky Way and 132 deep sky objects, as an all-sky Planetarium, a Sky Map, the Earth seen from space in Orbit or a Sun Graph of the whole year, all on one animated timeline. Star positions follow from right ascension and declination through sidereal time (Meeus ch. 12), so the calendar year matters. An info panel gives rise and set times, azimuths and distances of the Sun and Moon, the day length and the Moon's phase.

- **Moon** - from the full lunar series in Meeus ch. 47, up to 5.1° off the ecliptic like the real one and corrected for topocentric parallax (up to ~1° near the horizon). The Sun and the Moon reach their true angular size when zoomed in, and always have it with `Real world` on in the Planetarium; the phase faces the Sun and carries earthshine. During a lunar eclipse Earth's shadow crosses the disc, sized by Danjon's rule as in NASA's predictions: shadow radii and magnitudes agree with NASA to the fourth decimal, contact times to within a minute.

- **Milky Way** - NASA's Deep Star Maps 2020, made from catalogues of 1.7 billion stars: star clouds, the dark lanes of dust from the Great Rift to the Coal Sack, and both Magellanic Clouds. A brighter sky washes it out from its faint edge in.

- **Limiting magnitude and star size** - `Mag ≤` hides everything fainter than the limit. It starts at 6; with `Real world` on, `6+` shows all the eye would see, and with it off the slider goes to `8+`, down to the catalogue's end. Three star sizes bring out the faint stars.

- **Real world** - the sky as the eye sees it, in brightness, colour and the stars left visible. Twilight follows measured sky brightness (ING on La Palma, Patat et al. 2006 at ESO Paranal, Koomen et al. 1952), moonlight Krisciunas & Schaefer; stars fade near the horizon, and a solar eclipse darkens the sky. `Bortle scale` adds the site's light pollution from a map between 65°S and 75°N (good to about half a magnitude in Europe) or a class set by hand; without it the sky is a rural one, class 3. `Glow toward towns` brightens the sky toward the towns within 150 km (a single-scattering model after Garstang).

- **Stars as light** - with `Real world` on in the Planetarium (dark theme), stars are points of light in their own colours, the brightest with fine rays, and planets carry four spikes. In twilight they come out as tiny dots and grow to that as the sky darkens. Stars twinkle, most near the horizon, while planets shine steadily. The Sun and the Moon keep their true size at every zoom. Twinkling pauses with Equipment, a Catalog photo or star trails, and when the system asks for reduced motion.

- **Water and Atoll** - under `Real world` in the Planetarium (dark theme, WebGL 2). `Water` comes on with `Real world` and turns the ground into open sea that mirrors the sky. `Waves` has four steps: `Off`, `Calm`, `Light` and `Ripples`; `Off` stops the water also while the time plays, which saves power. `Atoll` puts a coral atoll on it: a lagoon, a palm island with a beach to the north, and a telescope there that points at the object you picked, or else at the Sun by day and the brightest object by night.

- **Meteor showers** - the radiants of the showers active on the date and, while the time plays, their meteors at the rate the sky lets you see. Historical storms and outbursts come at their own time, such as the Leonids of 17 November 1966.

- **Deep sky** - the 110 Messier objects plus 22 showpieces Messier never listed, such as the Magellanic Clouds, ω Centauri and the Double Cluster, with a symbol per type at true angular size.

- **Planets** - from JPL's approximate Keplerian elements (Standish), corrected for light time: within a few arcseconds of JPL Horizons for Mercury and Venus, under 1′ for Mars and Jupiter, about 5′ for Saturn. Dot size follows brightness, and Mercury and Venus show as silhouettes when they transit the Sun. `Only naked eye` off adds Uranus and Neptune.

- **Sun Graph** - the year in the chosen time zone (`DST` for the real clock), with noon or midnight in the middle, moonlight shaded by the Moon's illumination, a lunar calendar with eclipses, and the hours of moonless astronomical night. Optional layers: the rise, transit and set of the planets, the nights of the meteor showers' maxima, the hours when the `Galactic center` stands high enough, and `Thin crescent`, the chance of catching the young or old Moon by Odeh's criterion.

- **Orbit** - the Earth from space at the chosen moment, with day, twilight and night, seasonal snow and sea ice, city lights, the Moon at its true distance and the stars behind; both kinds of eclipse come from the real geometry. `EARTH | MOON | SUN` picks the body to orbit (the Moon in NASA's LRO colour map; around the Sun the whole solar system at true distances, planets enlarged) and `EQU | ECL | HOR` levels the view.

- **Search** - finds the Sun, the Moon, the planets, 154 named stars, the constellations and the deep sky objects by name or catalogue number (`M31`, `NGC 224`, `Vega`, Czech constellation names too), turns the view to the object and says when it rises, culminates and sets and whether the eye can see it now.

- **Equipment** - frames the Planetarium as a telescope would: an eyepiece (`Visual`) with magnification, true field, exit pupil and limiting magnitude, or a camera (`Imaging`) with its field and image scale, turned north up by `EQ lock`. A camera on an alt-az mount can expose star trails inside its frame. The red `Mag ≤` then sets the limit inside the field only. Up to five setups compare in their own colours and save under a name; the built-in ones come from `data/equipment-presets.json`.

- **Image export** - saves the Sky Map and the Sun Graph as PNG, JPEG or WebP in 16:9 from HD to 8K UHD; a larger size brings sharper lines, not smaller labels.

- **Catalog** - the author's astrophotographs of landscapes, Solar System objects and deep-sky targets. A photo restores the date, time and place it was taken and marks its field on the sky; star trails run inside their frame and a tripod video plays in step with the sky. A calibrated photo can be laid over the Planetarium with adjustable opacity, so its stars sit on the drawn ones.

📍 **Set here** - fills in Location from the device's position (the browser asks for permission). If that is refused or unavailable, it falls back to an approximate, city-level position looked up from the IP address via ipapi.co or geojs.io, which then receive the visitor's IP address. Only on click, never automatically.

🕓 **Time zone with the Location** - Set here and a click on the globe also set the time zone of the new place, looked up offline and with the offset in force at the moment on screen; at sea, nautical time from the longitude. Night Sky's `Set now` takes the time zone of the Location, not the computer's.

🌍 **Select** - picks Location on a globe or a flat map built from Natural Earth data, with no map service involved; the 🌍 button in the top bar opens it from any mode. A bar along the top compares sunrise, twilight and sunset with up to four other places. Layers show the world's time zones with a search, light pollution on the Bortle scale, the day's length, the times of sunrise and sunset, night in four twilight steps with the lights of the cities, and towns.

💾 **Presets** - export a full calibration as JSON and reload it later.

⛶ **Fullscreen** - the button at the right end of the top bar gives any view the whole screen, with only that bar above it.

🔗 **Links** - the address names the view on screen (for example `#analyzer/sky-dome/planetarium/gen-3/7`, `#night-sky/visualization/orbit/sun` or `#eclipse/visualization/2027-08-02/map`), so a copied link opens the same view, in Gallery and Analyzer with the same photo.

🪡 **[Warp tool](https://zackjiri.github.io/solargraph/warp_tool.html)** - a companion page that bends a camera panorama onto the can's projection to make the real-scene layer for Split screen. Numbered pin pairs mark the same points on the scan and on the photo; with `Use L1 preset` the scan's calibration places the panorama and the pins only correct it. An edge comparison shows where the two still disagree. `Prepare L2` in the Analyzer opens it with the current scan, its panorama and saved pins.

🎯 **[Auto-calibration](https://zackjiri.github.io/solargraph/autocal_tool.html)** - a companion page that proposes a preset from the sun's streaks: outline them on an Enhanced scan, give the exposure dates and place, and it looks for the can's position in which every streak follows one day's path. Sunshine data and a landmark of known azimuth are optional and make the answer firmer. It shows several candidates and says how sure it is. `Auto-calibration ↗` in the Analyzer opens it with the current scan.

🌌 **[Photo calibration](https://zackjiri.github.io/solargraph/allsky_tool.html)** - a companion page that calibrates an astrophotograph for the Catalog: an all-sky panorama, a framed photo, or the Sun or the Moon. Turn and scale the predicted stars roughly onto the photo and press `Find stars`; a least-squares fit finds the direction, rotation, scale and lens distortion, and the page copies the entry's `calib` block.

---

## 📖 How to use

1. **Pick a mode** - `Gallery`, `Analyzer`, `Eclipse` or `Night Sky`.
2. **Gallery** - choose a Generation and an Image, then a view: Raw scan, Enhanced, or Split screen (drag the divider, swap sides with the button on it).
3. **Analyzer** - load a scan, then switch sub-views with the wheel picker: `3D Model` / `Image` / `Sun Graph` / `Sky Dome`.
   - Adjust the Calibration sliders until the projected grid lines up with the arcs in the photo.
   - Set Location and time zone, toggle overlays under Display.
   - The clock icon (top left) switches between apparent, mean and standard solar time.
   - Save your work with `Export` under Preset, and reload it later with `Import`.
4. **Eclipse** - pick an event in the Catalog, then scrub the time slider or press play; click the speed label to change the rate. `Load gallery` marks the moments of real photographs, `Find the greatest point` moves you to where the eclipse was deepest. The globe button opens the eclipse map, where a click picks a new place and, for a solar eclipse, a time bar moves the Moon's shadow over the Earth.
5. **Night Sky** - opens in the Planetarium at the current moment; drag to look around, scroll to zoom, and switch to `Sky Map`, `Orbit` or `Sun Graph` with the wheel picker. Play's speed is set on the ring around it. The crosshair locks the view on a point, the magnifier finds an object, and the eyepiece button shows what a telescope or a camera would frame. Under Display, `Real world` turns on the real sky (a yellow bar says when it is off). The `Catalog` above lists the astrophotographs.
6. **On a phone** - the app opens in a compact layout, best held sideways: the controls sit in a strip at the edge, the side panels open from its buttons, the info panels from their `i`, and a finger held still on a canvas reads values like a mouse cursor. Added to the Home Screen it runs full screen.

---

## 🛠 Troubleshooting

- **Blank canvas** - make sure a Generation and Image are selected in Gallery, or that a scan is loaded in Analyzer (`↩ Load new image`).
- **Calibration looks wrong** - hit `Reset calibration`, then work in order: Yaw, Pitch and Roll first, Horizon and Radius last.
- **`CHMI data` is greyed out** - measured data exists only for images with a matching station extract; not every solargraph has one.
- **`Split screen` is disabled** - it compares the Enhanced scan with a real scene photo, and not every image has one.
- **A section disappeared** - click the ▼ / ▶ triangle by its heading; sections collapse their contents, never themselves.
- **Date, location or time won't change in Night Sky** - they are locked while a Catalog photo is shown, so the frame stays true to it. Switch to another view or go back to the Catalog to unlock them.
- **No stars in Night Sky** - with `Real world` on, the sky shows only what the eye would see: nothing by day, few stars in twilight, under a bright Moon or in a light-polluted sky. Move the time into the night or switch `Real world` off, and check `Mag ≤`: it starts at 6, and deep sky objects follow the same limit, so most Messier objects need `6+`.
- **Search picked an object but the view did not turn** - it is below the horizon; its rise time is in the info panel. An object framed in red never rises at the chosen place.
- **Uranus or Neptune missing** - switch `Only naked eye` off under `Planets`. With `Real world` on, Neptune stays hidden: it is too faint for the eye.
- **On a phone** - everything works in the compact layout, but fine calibration is much easier on a tablet or desktop. On a small tablet the phone icon next to `i` switches to the compact layout, `Full layout` in its menu switches back.
- **Warp tool ignores `Use L1 preset`** - opened straight from the folder, the page cannot read `presets.json`; press `Load presets.json` in the red box once, or open it over http.
- **Changes don't show up** - this is static HTML and JavaScript with no build step; a hard refresh clears most stale state.

---

## 📄 License

Solargraphy Viewer is released under a non-commercial, attribution-required license.

You're free to use, copy, modify and share it, as long as it's not for commercial advantage or monetary gain, and you credit Jiri Zach as the original author in any copy or derivative you distribute.

Modified or redistributed versions stay under these same terms - no relicensing, no dropping the non-commercial restriction. Commercial use requires separate written permission from [the author](mailto:zack.jiri@gmail.com).

The software is provided as-is, with no warranty of any kind. Breaking these terms ends your rights under the license automatically.

All photographs published with the app - the solargraphs in the Gallery, the eclipse images in the Eclipse photo galleries and the astrophotographs and videos in the Night Sky Catalog - are the author's own work (the GEN-0 solargraph was made by Roman Dobusch from the author's installation) and are **not** covered by the license above. They may not be redistributed, republished, reused or modified, in whole or in part and in any medium, without prior written permission from the author.

Sunshine duration and air temperature measurements shown in the app come from the **open data** of the Czech Hydrometeorological Institute, licensed separately under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.cs).

Star, constellation (lines and names) and deep sky data in the Night Sky mode are vendored from [D3-Celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn (the stars fainter than 6, `stars.6-8.json`, in a compact layout made by `tools/stars-deep.py`), licensed separately under **BSD-3-Clause** - see [`data/celestial/NOTICE.md`](data/celestial/NOTICE.md) for the full license text and original catalog sources. The table of star names used by the search (`data/celestial/starnames.json`) was compiled for this project from the IAU's list of star names.

The Milky Way map is made from [Deep Star Maps 2020](https://svs.gsfc.nasa.gov/4851/) by NASA's Scientific Visualization Studio (Ernie Wright), see `data/celestial/NOTICE.md`.

Land outlines in Orbit (`data/earth/land-110m.json`) come from the [world-atlas](https://github.com/topojson/world-atlas) package by Mike Bostock, licensed under **ISC**, with geometry from [Natural Earth](https://www.naturalearthdata.com/), which is in the **public domain**; the lakes (`data/earth/ne_110m_lakes.geojson`) come from Natural Earth directly, and the towns and cities on the globe (`data/earth/places-10m.js`, made by `tools/ne-places.py`) from its Populated Places, also public domain - see [`data/earth/NOTICE.md`](data/earth/NOTICE.md).

The Moon's surface map (`data/moon/lroc_color_2k.jpg`) is from the [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720) by **NASA's Scientific Visualization Studio**, built from Lunar Reconnaissance Orbiter Camera data (NASA / GSFC / Arizona State University). NASA imagery is generally not subject to copyright in the United States; it is credited here as NASA asks, and its use implies no endorsement by NASA - see [`data/moon/NOTICE.md`](data/moon/NOTICE.md).

The meteor showers in the Night Sky Sun Graph and Planetarium (`data/meteors/showers.js`) are a selection from the 2027 Meteor Shower Calendar. **Source: International Meteor Organization (IMO) – [www.imo.net](https://www.imo.net/)**; the times for the chosen place and the simulated meteors are calculated by the app, and IMO does not endorse it - see [`data/meteors/NOTICE.md`](data/meteors/NOTICE.md).

The time zone grid (`data/timezones/tz-grid.js`) is generated by `tools/tz-grid.js` from the boundaries of [timezone-boundary-builder](https://github.com/evansiroky/timezone-boundary-builder) (release 2026e), which are © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors and available under the **Open Database License (ODbL) 1.0**; the grid, a database derived from them, is under the same license. Zone names and rules come from the IANA tz database, in the **public domain**, whose `zone.tab`, `iso3166.tab` and `backward` (tzdata 2026e) are vendored unmodified in `data/timezones/tzdata/` for the time zones search - see [`data/timezones/NOTICE.md`](data/timezones/NOTICE.md).

The light pollution map (`data/lightpollution/`) is computed by `tools/lp-grid.py` from the [VIIRS Nighttime Lights](https://eogdata.mines.edu/products/vnl/) annual composite 2025 (VNL v2.2) by the Earth Observation Group, Payne Institute for Public Policy, Colorado School of Mines, available under **CC BY 4.0**, and calibrated against measured sky brightness; the same data, unspread, give the towns' light for the glow toward them - see [`data/lightpollution/NOTICE.md`](data/lightpollution/NOTICE.md).

---

© 2026 [Jiri Zach](mailto:zack.jiri@gmail.com)
