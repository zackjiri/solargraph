# Meteor showers: provenance and credit

**Source: International Meteor Organization (IMO) – [www.imo.net](https://www.imo.net/)**

`showers.js` holds a selection of 15 showers from Table 5, *Working List of Visual Meteor Showers*,
and Table 6, radiant positions during the year,
of the *2027 Meteor Shower Calendar*, edited by Jürgen Rendtel, International Meteor Organization,
IMO INFO(3-26) ([PDF](https://www.imo.net/files/meteor-shower/cal2027.pdf), read 28 Dec 2026).

## What is taken from IMO

Name, three-letter code, solar longitude of the maximum (J2000.0), radiant at the maximum, ZHR,
velocity, population index, days of activity and the radiant's positions on them.

Selection: showers seen at night with a listed ZHR of at least 10, and six weaker ones known for
outbursts (June Bootids, Aurigids, Draconids, α-Monocerotids, Phoenicids, Andromedids). Left out are the daytime
Arietids, and the Puppid-Velids, whose listed date is a reference for the radiant, not a true maximum.

## What the app calculates

The date and time of the maximum in a given year (from the solar longitude), the night closest to it,
the hours with the radiant up in a dark sky, the best time to look, the radiant's height and the
Moon; in the Planetarium the hourly rate for the place and its sky, and the simulated meteors.
These are not IMO values.

## Other sources

- Rise and fall of the activity (`prof`): P. Jenniskens, *Meteor stream activity I. The annual
  streams*, Astronomy and Astrophysics 287, 990-1013 (1994), as listed by the Dutch Meteor Society
  ([datalist](https://faculty.kfupm.edu.sa/PHYS/alshukri/Leonids/datalist.html), read 29 Dec 2026).
  The April Lyrids and the Leonids are marked there as under revision; their values are estimates of
  this project (`est: true`).
- Outbursts and storms (`out`; a peak rate is often uncertain by a factor of two or more, and what is
  marked `'e'` is a rough estimate, the widths mostly this project's):
  - Leonids 1832 to 1998: P. Brown, thesis, chapter 5, Table 5.1
    ([PDF](https://aquarid.physics.uwo.ca/~pbrown/chap5.pdf)); 1999: IMO and the Australian
    [Space Weather Services](https://www.sws.bom.gov.au/Educational/4/1/1); 2000: Brown et al., MNRAS 335, 473;
    2001 and 2002: IMO ([2001](https://www.imo.net/leonids-2001-updated-profile/),
    [2002](https://www.imo.net/leonids-2002/)), the second peak of 2001 from a single observer's count
    (Space Weather Services); 2027, predicted: the IMO calendar.
  - Draconids: A. Egal et al. (2019), [arXiv:1904.12185](https://arxiv.org/abs/1904.12185).
  - Perseids 1991 to 1993: Brown and Rendtel (1996), 1991 and 1992 at the longitude of 1993; 2016: IMO video
    and visual reports; 2028, predicted: [Space.com](https://www.space.com/perseid-meteor-shower-storm-2028),
    forecasts from 200 to over 1000.
  - Lyrids 1982: [NASA NTRS 19930010011](https://ntrs.nasa.gov/api/citations/19930010011/downloads/19930010011.pdf);
    Ursids 1986: [arXiv:1703.09640](https://arxiv.org/pdf/1703.09640); α-Monocerotids 1995: Dutch Meteor
    Society and IAUC 6265 (rates from 220 to 500); Aurigids 2007: ESA and
    [arXiv:2209.10654](https://arxiv.org/pdf/2209.10654); Phoenicids 1956: the IMO calendar.
  - Lyrids 1803, Andromedids 1872 and 1885 (radiant: [arXiv:1209.5980](https://arxiv.org/abs/1209.5980)),
    α-Monocerotids 1925 and 1935, June Bootids 1998: Wikipedia; the hour is an estimate.
- Chance of noticing a meteor: R. Koschack, J. Rendtel, WGN 18, 119-140 (1990), by the formula of the R
  package [vismeteor](https://search.r-project.org/CRAN/refmans/vismeteor/html/vmperception.html).

## Use

IMO allows its data to be used and shared with credit
([Using IMO data](https://www.imo.net/about/using-imo-data/)). It asks to be contacted before the
Calendar or a whole dataset is republished, so only the selection above is kept here. IMO does not
endorse this app. The calendar is published yearly: check the values against the current edition.
