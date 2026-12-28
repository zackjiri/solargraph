// Meteor showers of the Night Sky Sun Graph: a selection from Table 5 (Working List of Visual Meteor
// Showers) of the 2027 Meteor Shower Calendar, ed. J. Rendtel, IMO INFO(3-26).
// Source: International Meteor Organization (IMO) – www.imo.net. See NOTICE.md in this folder.
// lon: solar longitude of the maximum (deg, J2000.0), exact: false where IMO gives it to whole
// degrees only (the day, not the hour); ra, dec: radiant at the maximum (deg); zhr as printed.
window.IMO_SHOWERS = [
  { code: 'QUA', name: 'Quadrantids',      lon: 283.15, exact: true,  ra: 230, dec: 49,  zhr: '80+' },
  { code: 'LYR', name: 'April Lyrids',     lon: 32.32,  exact: true,  ra: 271, dec: 34,  zhr: '18' },
  { code: 'ETA', name: 'η-Aquariids',      lon: 45.5,   exact: true,  ra: 338, dec: -1,  zhr: '50' },
  { code: 'SDA', name: 'S. δ-Aquariids',   lon: 128,    exact: false, ra: 340, dec: -16, zhr: '25' },
  { code: 'PER', name: 'Perseids',         lon: 140.0,  exact: true,  ra: 48,  dec: 58,  zhr: '110+' },
  { code: 'ORI', name: 'Orionids',         lon: 208,    exact: false, ra: 95,  dec: 16,  zhr: '20' },
  { code: 'LEO', name: 'Leonids',          lon: 235.27, exact: true,  ra: 152, dec: 22,  zhr: '15+' },
  { code: 'GEM', name: 'Geminids',         lon: 262.2,  exact: true,  ra: 112, dec: 33,  zhr: '150' },
  { code: 'URS', name: 'Ursids',           lon: 270.7,  exact: true,  ra: 217, dec: 76,  zhr: '10' },
];
