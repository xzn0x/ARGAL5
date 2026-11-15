/* ==========================================================================
   ARGAL - Core Scientific Datasets, Physical Telemetry & ML Matching Engine
   ========================================================================== */

const ARGAL_FEATURES = [
  { key: 'temp', label: 'Surface Temp', lo: -150.0, hi: 50.0, unit: '°C', desc: 'Mean diurnal surface temperature regime', weight: 1.0 },
  { key: 'press', label: 'Atm. Pressure', lo: 0.0, hi: 1013.0, unit: 'mbar', desc: 'Surface ambient atmospheric pressure', weight: 1.0 },
  { key: 'uv', label: 'Solar / UV Flux', lo: 0.0, hi: 1360.0, unit: 'W/m²', desc: 'Incident solar flux and UV surface radiation', weight: 1.0 },
  { key: 'elev', label: 'Relief Variance', lo: 0.0, hi: 15.0, unit: 'km', desc: 'Local topographic variance and structural relief', weight: 1.0 },
  { key: 'grain', label: 'Regolith Grain', lo: 0.01, hi: 10.0, unit: 'mm', desc: 'Mean particulate diameter of surface regolith / soil', weight: 1.0 },
  { key: 'slope', label: 'Mean Slope', lo: 0.0, hi: 45.0, unit: 'deg', desc: 'Average regional slope inclination', weight: 1.0 }
];

const ARGAL_SITES = {
  mars: [
  {
    "name": "Jezero Crater",
    "body": "mars",
    "lat": 18.38,
    "lon": 77.58,
    "desc": "Perseverance rover target: Noachian/Hesperian paleolake with well-preserved river delta, smectite clay, and carbonates.",
    "features": {
      "temp": -65.0,
      "press": 6.1,
      "uv": 590.0,
      "elev": 2.5,
      "grain": 0.2,
      "slope": 12.0
    },
    "featured": true,
    "ref_code": "JEZ-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Gale Crater",
    "body": "mars",
    "lat": -4.59,
    "lon": 137.44,
    "desc": "Curiosity rover target: 5.5 km high sedimentary mound (Aeolis Mons) exhibiting clay-to-sulfate transition.",
    "features": {
      "temp": -50.0,
      "press": 7.5,
      "uv": 620.0,
      "elev": 5.5,
      "grain": 0.3,
      "slope": 18.0
    },
    "featured": true,
    "ref_code": "GAL-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Olympus Mons",
    "body": "mars",
    "lat": 18.65,
    "lon": -133.8,
    "desc": "Immense basaltic shield volcano rising 22 km with towering basal scarps and multi-ringed summit caldera complex.",
    "features": {
      "temp": -75.0,
      "press": 0.7,
      "uv": 710.0,
      "elev": 15.0,
      "grain": 0.5,
      "slope": 8.0
    },
    "featured": true,
    "ref_code": "OLY-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Valles Marineris",
    "body": "mars",
    "lat": -13.9,
    "lon": -59.2,
    "desc": "Vast rift canyon chasm spanning 4,000 km with layered sulfate benches and active recurring slope lineae (RSL).",
    "features": {
      "temp": -40.0,
      "press": 9.0,
      "uv": 580.0,
      "elev": 7.0,
      "grain": 0.4,
      "slope": 35.0
    },
    "featured": true,
    "ref_code": "VAL-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Gusev Crater",
    "body": "mars",
    "lat": -14.57,
    "lon": 175.47,
    "desc": "Ancient crater flooded by basaltic plain; Columbia Hills hydrothermal silica deposits investigated by Spirit.",
    "features": {
      "temp": -45.0,
      "press": 6.8,
      "uv": 630.0,
      "elev": 2.1,
      "grain": 0.25,
      "slope": 9.0
    },
    "featured": true,
    "ref_code": "GUS-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Planum Boreum",
    "body": "mars",
    "lat": 85.0,
    "lon": 0.0,
    "desc": "North polar layered deposits consisting of interbedded water ice and aeolian dust caps with chasmata spiral troughs.",
    "features": {
      "temp": -120.0,
      "press": 4.5,
      "uv": 180.0,
      "elev": 3.0,
      "grain": 0.1,
      "slope": 6.0
    },
    "featured": true,
    "ref_code": "BOR-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Meridiani Planum",
    "body": "mars",
    "lat": -0.19,
    "lon": -2.05,
    "desc": "Smooth sedimentary plain with gray crystalline hematite concretions and jarosite acid-sulfate evaporite beds.",
    "features": {
      "temp": -48.0,
      "press": 7.1,
      "uv": 605.0,
      "elev": 0.9,
      "grain": 0.18,
      "slope": 3.0
    },
    "featured": true,
    "ref_code": "MER-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Elysium Mons",
    "body": "mars",
    "lat": 25.02,
    "lon": 147.21,
    "desc": "Large volcanic shield bordered by graben and fissure networks of Cerberus Fossae where young lavas erupted.",
    "features": {
      "temp": -62.0,
      "press": 3.2,
      "uv": 640.0,
      "elev": 12.5,
      "grain": 0.45,
      "slope": 10.0
    },
    "featured": false,
    "ref_code": "ELY-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Mawrth Vallis",
    "body": "mars",
    "lat": 23.99,
    "lon": -18.96,
    "desc": "Ancient flood discharge channel exposing deeply stratified phyllosilicates (nontronite and montmorillonite).",
    "features": {
      "temp": -53.0,
      "press": 7.8,
      "uv": 595.0,
      "elev": 2.0,
      "grain": 0.15,
      "slope": 14.0
    },
    "featured": true,
    "ref_code": "MAW-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  },
  {
    "name": "Argyre Planitia",
    "body": "mars",
    "lat": -51.68,
    "lon": -43.81,
    "desc": "Southern highland impact basin containing sinuous glacial esker networks, gullies, and periglacial features.",
    "features": {
      "temp": -85.0,
      "press": 8.4,
      "uv": 420.0,
      "elev": 5.2,
      "grain": 0.28,
      "slope": 15.0
    },
    "featured": false,
    "ref_code": "ARG-01",
    "sensor": "MRO HiRISE RAW \u00b7 0.25 m/px"
  }
],
  moon: [
  {
    "name": "Shackleton Crater",
    "body": "moon",
    "lat": -89.9,
    "lon": 0.0,
    "desc": "Permanently shadowed ultra-cold impact crater at the lunar South Pole harboring volatile water ice deposits.",
    "features": {
      "temp": -150.0,
      "press": 0.0,
      "uv": 0.0,
      "elev": 4.2,
      "grain": 0.07,
      "slope": 28.0
    },
    "featured": true,
    "ref_code": "LUN-01",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "Tycho Crater",
    "body": "moon",
    "lat": -43.3,
    "lon": -11.2,
    "desc": "Copernican-era impact crater with a prominent 1.6 km central peak and high-albedo ejecta ray system.",
    "features": {
      "temp": -80.0,
      "press": 0.0,
      "uv": 1360.0,
      "elev": 4.8,
      "grain": 0.15,
      "slope": 32.0
    },
    "featured": true,
    "ref_code": "LUN-02",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "Aristarchus Plateau",
    "body": "moon",
    "lat": 23.7,
    "lon": -47.4,
    "desc": "Elevated volcanic plateau with extensive regional pyroclastic glass blankets and radon gas emissions.",
    "features": {
      "temp": -60.0,
      "press": 0.0,
      "uv": 1360.0,
      "elev": 2.1,
      "grain": 0.05,
      "slope": 14.0
    },
    "featured": true,
    "ref_code": "LUN-03",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "Hadley Rille (Apollo 15)",
    "body": "moon",
    "lat": 26.1,
    "lon": 3.6,
    "desc": "Deep sinuous collapsed lava channel meandering across Mare Imbrium foothills of Montes Apenninus.",
    "features": {
      "temp": -55.0,
      "press": 0.0,
      "uv": 1360.0,
      "elev": 1.5,
      "grain": 0.08,
      "slope": 18.0
    },
    "featured": true,
    "ref_code": "LUN-04",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "Mare Tranquillitatis",
    "body": "moon",
    "lat": 8.5,
    "lon": 31.4,
    "desc": "Ancient titanium-rich basaltic plain with high ilmenite concentration; Apollo 11 historical landing site.",
    "features": {
      "temp": -20.0,
      "press": 0.0,
      "uv": 1360.0,
      "elev": 0.4,
      "grain": 0.04,
      "slope": 4.0
    },
    "featured": true,
    "ref_code": "LUN-05",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "South Pole-Aitken Basin",
    "body": "moon",
    "lat": -53.0,
    "lon": 169.0,
    "desc": "One of the Solar System's largest impact basins, excavating deep lunar lower crust and upper mantle strata.",
    "features": {
      "temp": -130.0,
      "press": 0.0,
      "uv": 300.0,
      "elev": 8.2,
      "grain": 0.09,
      "slope": 22.0
    },
    "featured": true,
    "ref_code": "LUN-06",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "Oceanus Procellarum",
    "body": "moon",
    "lat": 18.4,
    "lon": -57.4,
    "desc": "Expansive lunar mare flooded by successive basaltic flows exhibiting high KREEP geochemical anomaly.",
    "features": {
      "temp": -30.0,
      "press": 0.0,
      "uv": 1360.0,
      "elev": 0.6,
      "grain": 0.06,
      "slope": 5.0
    },
    "featured": false,
    "ref_code": "LUN-07",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "Copernicus Crater",
    "body": "moon",
    "lat": 9.62,
    "lon": -20.08,
    "desc": "Benchmark lunar complex impact crater featuring terraced rim walls and olivine-bearing central peaks.",
    "features": {
      "temp": -45.0,
      "press": 0.0,
      "uv": 1360.0,
      "elev": 3.8,
      "grain": 0.12,
      "slope": 26.0
    },
    "featured": false,
    "ref_code": "LUN-08",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "Marius Hills",
    "body": "moon",
    "lat": 12.5,
    "lon": -54.0,
    "desc": "Dense volcanic field containing low-profile domes, pyroclastic cones, and intact lava tube skylights.",
    "features": {
      "temp": -40.0,
      "press": 0.0,
      "uv": 1360.0,
      "elev": 1.2,
      "grain": 0.08,
      "slope": 16.0
    },
    "featured": true,
    "ref_code": "LUN-09",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  },
  {
    "name": "Fra Mauro",
    "body": "moon",
    "lat": -3.64,
    "lon": -17.47,
    "desc": "Hummocky impact ejecta blanket deposited by the catastrophic Imbrium basin impact (Apollo 14 site).",
    "features": {
      "temp": -25.0,
      "press": 0.0,
      "uv": 1360.0,
      "elev": 0.8,
      "grain": 0.07,
      "slope": 11.0
    },
    "featured": false,
    "ref_code": "LUN-10",
    "sensor": "NASA LRO NAC RAW \u00b7 0.50 m/px"
  }
],
  earth: [
  {
    "name": "Lake Salda, Turkey",
    "body": "earth",
    "lat": 37.55,
    "lon": 29.68,
    "desc": "High-alkaline hydromagnesite microbialite shorelines; premier terrestrial mineral and morphological analogue for Jezero paleolake delta.",
    "features": {
      "temp": 15.0,
      "press": 880.0,
      "uv": 950.0,
      "elev": 1.2,
      "grain": 0.3,
      "slope": 10.0
    },
    "featured": true,
    "ref_code": "TER-01",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Devon Island HMP, Canada",
    "body": "earth",
    "lat": 75.38,
    "lon": -89.81,
    "desc": "Haughton impact structure set in High Arctic polar desert; premier shock-metamorphosed carbonate impact analogue for Moon and Mars.",
    "features": {
      "temp": -16.0,
      "press": 1010.0,
      "uv": 320.0,
      "elev": 1.8,
      "grain": 0.4,
      "slope": 16.0
    },
    "featured": true,
    "ref_code": "TER-02",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Atacama Desert, Chile",
    "body": "earth",
    "lat": -24.5,
    "lon": -69.25,
    "desc": "Hyper-arid Yungay core with perchlorate-rich soils and extreme UV fluence; benchmark Mars soil chemistry and organic preservation analogue.",
    "features": {
      "temp": 18.0,
      "press": 760.0,
      "uv": 1250.0,
      "elev": 2.8,
      "grain": 0.2,
      "slope": 8.0
    },
    "featured": true,
    "ref_code": "TER-03",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Hawaii Basalt Lava Tubes, USA",
    "body": "earth",
    "lat": 19.42,
    "lon": -155.28,
    "desc": "Kilauea / Mauna Loa tholeiitic basalt lava tubes and skylights; primary morphological analogue for lunar and Martian subterranean habitats.",
    "features": {
      "temp": 21.0,
      "press": 900.0,
      "uv": 1100.0,
      "elev": 2.4,
      "grain": 0.6,
      "slope": 14.0
    },
    "featured": true,
    "ref_code": "TER-04",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "McMurdo Dry Valleys, Antarctica",
    "body": "earth",
    "lat": -77.5,
    "lon": 162.5,
    "desc": "Ice-free hyper-arid polar desert characterized by sandstone permafrost polygons, cryptoendolithic lichens, and sub-zero katabatic winds.",
    "features": {
      "temp": -25.0,
      "press": 980.0,
      "uv": 450.0,
      "elev": 1.5,
      "grain": 0.3,
      "slope": 22.0
    },
    "featured": true,
    "ref_code": "TER-05",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Rio Tinto, Spain",
    "body": "earth",
    "lat": 37.69,
    "lon": -6.55,
    "desc": "Acidic iron-sulfate river system (pH 1.5\u20132.5) precipitating jarosite and goethite; geochemical twin for Martian sulfate lakebed deposits.",
    "features": {
      "temp": 19.0,
      "press": 1005.0,
      "uv": 920.0,
      "elev": 0.3,
      "grain": 0.15,
      "slope": 7.0
    },
    "featured": true,
    "ref_code": "TER-06",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Svalbard (AMASE), Norway",
    "body": "earth",
    "lat": 78.22,
    "lon": 15.65,
    "desc": "High Arctic volcanic centers (Sverrefjell) cutting permafrost; basaltic carbonate globules analogue for Allan Hills Martian meteorite.",
    "features": {
      "temp": -6.0,
      "press": 1008.0,
      "uv": 310.0,
      "elev": 0.9,
      "grain": 0.5,
      "slope": 19.0
    },
    "featured": true,
    "ref_code": "TER-07",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Meteor Crater, Arizona, USA",
    "body": "earth",
    "lat": 35.03,
    "lon": -111.02,
    "desc": "Pristine 1.2 km simple bowl-shaped meteorite impact crater; classic Apollo astronaut geological training ground.",
    "features": {
      "temp": 16.0,
      "press": 830.0,
      "uv": 1180.0,
      "elev": 0.2,
      "grain": 0.25,
      "slope": 31.0
    },
    "featured": true,
    "ref_code": "TER-08",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Danakil Depression, Ethiopia",
    "body": "earth",
    "lat": 14.24,
    "lon": 40.3,
    "desc": "Hyper-saline, boiling acid-sulfur hydrothermal pools in an active volcanic rift; analogue for early Martian hydrothermal vents.",
    "features": {
      "temp": 38.0,
      "press": 1025.0,
      "uv": 1150.0,
      "elev": 0.5,
      "grain": 0.1,
      "slope": 5.0
    },
    "featured": true,
    "ref_code": "TER-09",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Craters of the Moon, Idaho, USA",
    "body": "earth",
    "lat": 43.46,
    "lon": -113.56,
    "desc": "Young basaltic lava fields, spatter cones, and rift eruptions in the Snake River Plain; historic Apollo astronaut training venue.",
    "features": {
      "temp": 9.0,
      "press": 850.0,
      "uv": 1050.0,
      "elev": 0.6,
      "grain": 0.45,
      "slope": 13.0
    },
    "featured": true,
    "ref_code": "TER-10",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Pilbara Craton, Australia",
    "body": "earth",
    "lat": -21.28,
    "lon": 119.75,
    "desc": "Ancient 3.5 Ga Archean greenstone terrane with bedded barite and fossilized stromatolites; early Mars biosignature search benchmark.",
    "features": {
      "temp": 28.0,
      "press": 990.0,
      "uv": 1280.0,
      "elev": 0.7,
      "grain": 0.2,
      "slope": 11.0
    },
    "featured": false,
    "ref_code": "TER-11",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Mojave Desert (Death Valley / Amboy), USA",
    "body": "earth",
    "lat": 36.53,
    "lon": -116.93,
    "desc": "Arid salt basins, alluvial fans, and young basaltic maar craters; field testbed for Curiosity and Perseverance instruments.",
    "features": {
      "temp": 26.0,
      "press": 1015.0,
      "uv": 1220.0,
      "elev": 1.4,
      "grain": 0.35,
      "slope": 12.0
    },
    "featured": false,
    "ref_code": "TER-12",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Iceland Volcanic Highlands (Askja / Holuhraun)",
    "body": "earth",
    "lat": 65.03,
    "lon": -16.75,
    "desc": "Vast basaltic volcanic sand deserts and glacio-volcanic palagonite formations; primary lunar geology training site for Apollo missions.",
    "features": {
      "temp": 1.0,
      "press": 910.0,
      "uv": 480.0,
      "elev": 1.1,
      "grain": 0.55,
      "slope": 17.0
    },
    "featured": false,
    "ref_code": "TER-13",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Namib Desert Sand Sea, Namibia",
    "body": "earth",
    "lat": -24.75,
    "lon": 15.28,
    "desc": "Vast hyper-arid linear and star dune field driven by directional wind regimes; analogue for Martian aeolian sediment dynamics.",
    "features": {
      "temp": 22.0,
      "press": 980.0,
      "uv": 1210.0,
      "elev": 0.8,
      "grain": 0.18,
      "slope": 20.0
    },
    "featured": false,
    "ref_code": "TER-14",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  },
  {
    "name": "Zzyzx / Soda Lake, California, USA",
    "body": "earth",
    "lat": 35.14,
    "lon": -116.11,
    "desc": "Desiccated saline playa lake with efflorescent crusts and shallow brines; analogue for evaporite deposition in Martian paleolakes.",
    "features": {
      "temp": 24.0,
      "press": 1000.0,
      "uv": 1200.0,
      "elev": 0.4,
      "grain": 0.08,
      "slope": 4.0
    },
    "featured": false,
    "ref_code": "TER-15",
    "sensor": "CALIBRATED POLAR / HYPERSPECTRAL \u00b7 0.10 m/px"
  }
]
};

const TERRAIN_REGIMES = [
  {
    regime_id: 'regime_delta',
    regime_name: 'River Deltas & Lacustrine Basins',
    regime_badge: 'Deltaic Basin',
    icon: '🌊',
    description: 'Lacustrine silt, phyllosilicate clays, stratified alluvial fans and low-to-moderate surface slope.',
    centroid: { elev: 2.2, grain: 0.25, slope: 11.0 }
  },
  {
    regime_id: 'regime_playa',
    regime_name: 'Hyper-Arid Desert Regimes & Playas',
    regime_badge: 'Arid Playa',
    icon: '🏜️',
    description: 'Wind-sculpted yardangs, active barchan dune fields, evaporite salt flats and hyper-arid regolith.',
    centroid: { elev: 1.5, grain: 0.35, slope: 8.5 }
  },
  {
    regime_id: 'regime_polar',
    regime_name: 'Polar Permafrost & Cryospheric Deserts',
    regime_badge: 'Polar Permafrost',
    icon: '❄️',
    description: 'Patterned ground ice polygons, sublimation thermokarst, and perennially ice-rich cryolithosphere.',
    centroid: { elev: 1.8, grain: 0.40, slope: 15.0 }
  },
  {
    regime_id: 'regime_volcanic_shield',
    regime_name: 'Shield Volcanoes & Basaltic Scarps',
    regime_badge: 'Volcanic Shield',
    icon: '🌋',
    description: 'Vast layered basaltic shield slopes, massive summit calderas, and towering basal fault scarps.',
    centroid: { elev: 12.0, grain: 0.50, slope: 9.0 }
  },
  {
    regime_id: 'regime_volcanic_tube',
    regime_name: 'Volcanic Channels & Lava Tubes',
    regime_badge: 'Lava Tubes',
    icon: '🌋',
    description: 'Collapsed sinuous lava rilles, tholeiitic basalt plains, and moderate-gradient volcanic delta plains.',
    centroid: { elev: 2.5, grain: 0.30, slope: 14.0 }
  },
  {
    regime_id: 'regime_basin',
    regime_name: 'Deep Impact Basins & Central Massifs',
    regime_badge: 'Deep Basin',
    icon: '🪐',
    description: 'Vast multi-kilometer deep impact basins with stratified sedimentary central mounds.',
    centroid: { elev: 4.0, grain: 0.15, slope: 25.0 }
  }
];

function classifyTerrainRegime(feats) {
  if (!feats) return TERRAIN_REGIMES[0];
  let bestRegime = TERRAIN_REGIMES[0];
  let minD = Infinity;

  TERRAIN_REGIMES.forEach(r => {
    const dElev = Math.abs((feats.elev ?? 1.0) - r.centroid.elev) / 15.0;
    const dGrain = Math.abs((feats.grain ?? 0.2) - r.centroid.grain) / 10.0;
    const dSlope = Math.abs((feats.slope ?? 10.0) - r.centroid.slope) / 45.0;
    const dist = Math.sqrt(dElev * dElev + dGrain * dGrain + dSlope * dSlope);
    if (dist < minD) {
      minD = dist;
      bestRegime = r;
    }
  });

  return bestRegime;
}

function findNearestBenchmarkSite(body, lat, lon, tolerance = 2.5) {
  if (!body || lat === undefined || lon === undefined) return null;
  const sites = ARGAL_SITES[body] || [];
  let best = null;
  let minDist = tolerance;
  for (const s of sites) {
    let dLon = Math.abs(s.lon - lon);
    if (dLon > 180) dLon = 360 - dLon;
    const d = Math.hypot(s.lat - lat, dLon);
    if (d <= minDist) {
      minDist = d;
      best = s;
    }
  }
  return best;
}

function samplePlanetaryTelemetry(body, lat, lon) {
  const isMars = body === 'mars';
  const latAbs = Math.abs(lat);
  
  // Latitude-dependent thermal regime
  const temp = isMars
    ? +(-55.0 - 55.0 * Math.pow(latAbs / 90.0, 1.4)).toFixed(1)
    : +(-40.0 - 110.0 * Math.pow(latAbs / 90.0, 1.6)).toFixed(1);
    
  // Atmospheric pressure
  const press = isMars
    ? +(6.1 * (1.0 - 0.25 * Math.sin(latAbs * Math.PI / 180.0))).toFixed(1)
    : 0.0;
    
  // Solar flux
  const uv = isMars
    ? Math.max(80.0, +(590.0 * Math.cos(lat * Math.PI / 180.0)).toFixed(1))
    : Math.max(0.0, +(1360.0 * Math.cos(lat * Math.PI / 180.0)).toFixed(1));
    
  const elev = +(1.5 + 2.5 * Math.sin((lat + lon) * Math.PI / 45.0)).toFixed(1);
  const grain = isMars ? 0.25 : 0.08;
  const slope = +(10.0 + 8.0 * Math.abs(Math.cos(lat * Math.PI / 30.0))).toFixed(1);

  return { temp, press, uv, elev: Math.max(0.5, elev), grain, slope };
}

function computeLocalMatches(targetSite) {
  const earthSites = ARGAL_SITES.earth || [];
  const sFeats = targetSite.features || {};

  const qFeats = {};
  ARGAL_FEATURES.forEach(f => {
    qFeats[f.key] = sFeats[f.key] !== undefined ? sFeats[f.key] : f.lo;
  });

  const terrainKeys = ['elev', 'grain', 'slope'];
  const telemetryKeys = ['temp', 'press', 'uv'];

  return earthSites.map(e => {
    const eFeats = e.features || {};
    const holds = [];
    const breaks = [];
    const featAttributions = {};

    let terrainSimTotal = 0;
    let terrainCount = 0;
    let telemetrySimTotal = 0;
    let telemetryCount = 0;

    ARGAL_FEATURES.forEach(f => {
      const qVal = qFeats[f.key] ?? 0;
      const cVal = eFeats[f.key] ?? 0;
      const span = (f.hi - f.lo) || 1;
      const dist = Math.abs(qVal - cVal) / span;
      const sim = Math.max(0, 1 - dist);

      if (terrainKeys.includes(f.key)) {
        terrainSimTotal += sim;
        terrainCount++;
      } else {
        telemetrySimTotal += sim;
        telemetryCount++;
      }

      featAttributions[f.key] = sim;

      if (dist < 0.25) holds.push(f.key);
      else if (dist > 0.50) breaks.push(f.key);
    });

    const terrainScore = Math.round((terrainSimTotal / Math.max(terrainCount, 1)) * 100);
    const telemetryScore = Math.round((telemetrySimTotal / Math.max(telemetryCount, 1)) * 100);
    const combinedScore = Math.min(99, Math.max(35, Math.round(terrainScore * 0.60 + telemetryScore * 0.40)));

    return {
      ...e,
      score: combinedScore,
      terrain_score: terrainScore,
      telemetry_score: telemetryScore,
      holds,
      breaks,
      regime: classifyTerrainRegime(eFeats)
    };
  }).sort((a, b) => b.score - a.score);
}

const EARTH_ANALOGUE_MISSION_PROFILES = {
  "Lake Salda, Turkey": {
    terrain_desc: "Sublacustrine microbialite shorelines and hydromagnesite beaches with fine alkaline sediments.",
    subsystems_tested: [
      "Deltaic sediment wheel grouser traction & drawbar pull",
      "Carbonate & clay spectrometer calibration (SHERLOC / PIXL / SuperCam)",
      "Lacustrine mudstone percussive drill bit penetration",
      "Autonomous shoreline route planning avoiding soft water-saturated mud"
    ],
    tested_rovers: ["NASA Mars 2020 (Perseverance Science Team)", "ESA Rosalind Franklin Instrument Calibration", "ITU Rover Team"],
    field_experiments: [
      {
        title: "Microbialite Carbonate Drill & Sample Caching Protocol",
        desc: "Drill 8 cm cylindrical rock cores into hydromagnesite terraces to calibrate core-breakoff mechanisms and sample hermetic sealing."
      },
      {
        title: "Deltaic Sand Ripple Wheel Traction & Slip Benchmark",
        desc: "Drive test rover across loose shoreline sands at 0.1 m/s to measure wheel sinkage and calibrate autonomous visual slip compensation."
      },
      {
        title: "Multi-Spectral Mineralogy Survey under Open Ambient Light",
        desc: "Calibrate UV-fluorescence and Raman spectrometers against high-magnesium carbonates to benchmark biosignature detection thresholds."
      },
      {
        title: "Simulated Science Team Blind Traverse Sequencing",
        desc: "Remote science team plans 100-meter traverse based only on orbital imagery, evaluating tactical command cycle turnaround times."
      }
    ]
  },

  "Devon Island HMP, Canada": {
    terrain_desc: "Haughton 20-km complex impact structure in High Arctic polar desert with shattered breccia and permafrost till.",
    subsystems_tested: [
      "Impact breccia shatter cone drill coring & bit wear",
      "Polar cryogenic permafrost wheel traction and ice stud testing",
      "Long-range autonomous traverse across boulder-strewn crater floors",
      "Astronaut EVA pressurized suit mobility and geological field sampling"
    ],
    tested_rovers: ["NASA Haughton-Mars Project (HMP) Rovers", "NASA K-10 Rover", "Carnegie Mellon Nomad", "Mars Society FMARS Outpost"],
    field_experiments: [
      {
        title: "Long-Range Autonomous Traverse over Impact Scree",
        desc: "Execute a 1.5 km autonomous drive over chaotic boulder fields using stereo hazard avoidance cameras without human intervention."
      },
      {
        title: "Permafrost Deep Augering & Volatile Extraction Protocol",
        desc: "Deploy a 1-meter rotary-percussive drill into cryogenic Arctic permafrost to test auger flight thermal dissipation and core caching."
      },
      {
        title: "Pressurized Astronaut EVA Traverse & Sampling Simulation",
        desc: "Analog astronauts in pressurized suit simulators evaluate glove dexterity, hammer sample collection, and rover ingress/egress."
      },
      {
        title: "Extreme Thermal Cycle Telemetry & Avionics Cold-Soak Test",
        desc: "Operate rover avionics in sub-zero Arctic winds (-16°C to -30°C) to validate battery thermal insulation and heater duty cycles."
      }
    ]
  },

  "Atacama Desert, Chile": {
    terrain_desc: "Hyper-arid Yungay core with perchlorate-rich desiccated soils, gravel plains, and extreme UV fluence.",
    subsystems_tested: [
      "Ultra-dry loose sand wheel sinkage and slope climbing",
      "Perchlorate & sub-surface organic biomarker sensors (SOLID / MOMA)",
      "Autonomous 10-km desert endurance navigation",
      "Solar array dust accumulation and electrostatic cleaning trials"
    ],
    tested_rovers: ["NASA Zoë Astrobiology Rover", "ESA ExoMars Field Trials (SAFT)", "NASA ASTEP Life in the Atacama", "NASA K-Rex Rover"],
    field_experiments: [
      {
        title: "Sub-Surface Life Detection Deep Drilling (2-Meter Depth)",
        desc: "Autonomous deployment of 2-meter drill string to retrieve unweathered soil samples from hyper-arid horizons for organic assay."
      },
      {
        title: "Loose Aeolian Sand Dune Climbing & Slope Slip Profiling",
        desc: "Ascend 15° loose sand dunes to establish slip ratio curves and test aggressive chevron wheel grousers."
      },
      {
        title: "Multi-Sol Autonomous Drive without Earth Intervention",
        desc: "Execute 5 km multi-sol navigation relying exclusively on on-board visual odometry, sun compass, and local DEM generation."
      },
      {
        title: "Dust Deposition & Electrostatic Solar Cleaning Validation",
        desc: "Measure dust obscuration on solar panels and test electrodynamic dust shield (EDS) cleaning pulses under desert wind conditions."
      }
    ]
  },

  "Hawaii Basalt Lava Tubes, USA": {
    terrain_desc: "Massive tholeiitic basalt lava tubes, collapsed skylight pits, and rough aa/pahoehoe volcanic lava flows.",
    subsystems_tested: [
      "Tethered rappelling winch rovers for vertical pit descent",
      "Subterranean optical LiDAR 3D cave mapping without GPS",
      "Rough vesicular basalt wheel traction and puncture resistance",
      "Cave communication mesh relay and wireless node deployment"
    ],
    tested_rovers: ["NASA Desert RATS", "NASA PSTAR Biologic Rover", "ESA CAVES & PANGAEA", "NASA Axel Tethered Rover"],
    field_experiments: [
      {
        title: "Tethered Winch Descent into 30-Meter Vertical Skylight",
        desc: "Lower a secondary tethered two-wheeled rover (Axel class) over a sheer vertical basalt cliff to map cave interior walls."
      },
      {
        title: "Subterranean GPS-Denied LiDAR SLAM Cavern Mapping",
        desc: "Navigate 500 meters inside an unlit lava tube cavern using pulsed 3D LiDAR SLAM to build a centimeter-accurate point-cloud map."
      },
      {
        title: "Vesicular Basalt Wheel Puncture & Gouge Resistance Run",
        desc: "Drive over sharp, glass-rich aa lava ropes at 0.2 m/s to verify titanium/aluminum wheel tread integrity against tearing."
      },
      {
        title: "Wireless Subterranean Repeater Node Ejection Protocol",
        desc: "Deploy spring-loaded wireless radio repeaters at cave corners to maintain high-bandwidth communication with surface relay."
      }
    ]
  },

  "McMurdo Dry Valleys, Antarctica": {
    terrain_desc: "Hyper-arid ice-free polar desert valleys, cryogenic permafrost, stone pavements, and sub-surface glacial ice.",
    subsystems_tested: [
      "Cryogenic volatile sampling and cold-trap thermal drills",
      "Ice-penetrating radar ground-truth sounding",
      "Cryo-lubricated wheel hub motors rated to -50°C",
      "Autonomous navigation under low-angle grazing sunlight and long shadows"
    ],
    tested_rovers: ["NASA Cryo-Rover Projects", "NASA Sub-Ice Exploration Platforms", "NSF Polar Autonomous Vehicles"],
    field_experiments: [
      {
        title: "Cryogenic Volatile Core Drilling without Phase Change",
        desc: "Drill into ice-cemented regolith using chilled nitrogen gas purge to recover cores without melting volatile water/CO2 ice."
      },
      {
        title: "Ground-Penetrating Radar (GPR) Subsurface Ice Stratigraphy",
        desc: "Tow a 500 MHz GPR antenna array across stone pavements to detect buried glacier ice layers at 0.5 to 10-meter depths."
      },
      {
        title: "Low-Sun Grazing Shadow Obstacle Avoidance Benchmark",
        desc: "Test stereo camera obstacle detection under 5° solar elevation angles where exaggerated shadows confuse depth maps."
      },
      {
        title: "Cryogenic Dry Lubricant & Seal Durability Soak",
        desc: "Run wheel gearboxes continuously for 72 hours at -35°C to evaluate fluoropolymer dry-film lubricant degradation."
      }
    ]
  },

  "Rio Tinto, Spain": {
    terrain_desc: "Extreme acid-mine drainage gossan deposits rich in jarosite, goethite, hematite concretions, and iron-sulfate terraces.",
    subsystems_tested: [
      "Mössbauer & Raman spectrometer calibration on acid-sulfates",
      "Autonomous sampling of acidic hydrothermal evaporite beds",
      "Wheel corrosion resistance against sulfur-rich acidic soils",
      "Remote robotic bio-signature detection in iron oxide matrices"
    ],
    tested_rovers: ["NASA MARTE (Mars Astrobiology Research and Technology Experiment)", "ESA EuroGeoMars", "Austrian Space Forum (OeWF)"],
    field_experiments: [
      {
        title: "Acid-Sulfate Bedrock Core Drilling & Sample Preservation",
        desc: "Extract brittle jarosite/sulfate cores with low-vibration diamond coring bits to preserve fine sedimentary lamina."
      },
      {
        title: "Iron Oxide 'Blueberry' Concretion Mechanical Sorting Trial",
        desc: "Test rover robotic arm scoop and sieving mechanism to isolate millimeter-scale hematite spherules from loose sediment."
      },
      {
        title: "Sulfur-Resistant Wheel Seal & Bearing Exposure Run",
        desc: "Expose rover suspension seals to corrosive sulfurous dust to verify sealing against particulate ingress."
      },
      {
        title: "In-Situ CheMin X-Ray Diffraction Spectral Benchmark",
        desc: "Crush sampled sulfate rocks in miniature jaw-crusher and perform transmission X-ray diffraction to identify mineral phases."
      }
    ]
  },

  "Svalbard (AMASE), Norway": {
    terrain_desc: "High Arctic glacio-volcanic terrain with mantle xenolith basalts, carbonate globules, pingos, and active glaciers.",
    subsystems_tested: [
      "CheMin & SAM instrument protocols on hydrothermal carbonates",
      "Glacial moraine boulder navigation and slope stability",
      "Multi-instrument payload coordination on robotic mast",
      "Cold-tolerant sample collection and hermetic storage"
    ],
    tested_rovers: ["NASA Arctic Mars Analogue Svalbard Expedition (AMASE)", "NASA Mars 2020 Science Team", "ESA ExoMars Field Trials"],
    field_experiments: [
      {
        title: "Hydrothermal Carbonate Globule Micro-Imaging & Raman Assay",
        desc: "Scan basalt vesicles with close-up imager and micro-Raman laser to detect carbonate globules in volcanic matrices."
      },
      {
        title: "Unstable Glacial Moraine Talus Slope Traversal",
        desc: "Navigate a 19° unstable glacial moraine slope to evaluate rocker-bogie passive leveling and prevent catastrophic slide."
      },
      {
        title: "Deep Pingo Permafrost Core Acquisition",
        desc: "Sample ice-cored pingo mounds to test high-torque coring bits through alternating layers of frozen silt and solid ground ice."
      },
      {
        title: "Coordinated Rover Mast Multi-Instrument Scan Sequence",
        desc: "Execute automated wide-angle panoramic scan, target selection, and narrow-angle spectroscopic interrogation."
      }
    ]
  },

  "Meteor Crater, Arizona, USA": {
    terrain_desc: "Classic 1.2-km simple impact crater with steep terraced walls (31°), inverted flap stratigraphy, and ejecta blanket.",
    subsystems_tested: [
      "Steep crater wall climbing and rollover prevention",
      "Shocked quartz and impact melt breccia classification",
      "Astronaut field geology navigation and boulder traversal",
      "Crater rim high-bandwidth teleoperation and relay testing"
    ],
    tested_rovers: ["Apollo Astronaut Geological Field Training Ground", "NASA Desert RATS Rover", "USGS Planetary Field Trials"],
    field_experiments: [
      {
        title: "31° Steep Crater Incline Descent & Controlled Ascent",
        desc: "Drive testbed rover down inner crater scree slope to test regenerative braking and high-torque electric hub motors."
      },
      {
        title: "Inverted Stratigraphy Ejecta Mapping Protocol",
        desc: "Deploy automated multi-spectral cameras to identify inverted geological strata along the crater rim ramparts."
      },
      {
        title: "Astronaut Rover Ingress/Egress on Steep Terraces",
        desc: "Simulate emergency astronaut dismount and walk-back on loose 25° impact rubble in bulky EVA suits."
      },
      {
        title: "Shocked Impact Breccia Autonomous Core Drilling",
        desc: "Drill hard shock-metamorphosed Coconino sandstone to measure diamond drill bit tooth wear and vibration harmonics."
      }
    ]
  },

  "Danakil Depression, Ethiopia": {
    terrain_desc: "Hyper-saline boiling hydrothermal acid pools, sulfur crust chimneys, salt flats, and volcanic rift basins.",
    subsystems_tested: [
      "High-temperature electronic survival and active thermal cooling",
      "Corrosive acidic atmospheric gas sensor resilience (SO2 / H2S / Cl2)",
      "Brittle salt crust traversability and breakthrough prevention",
      "Extreme hydrothermal astrobiology sample acquisition"
    ],
    tested_rovers: ["Europlanet Analogue Field Campaign", "Bologna Astrobiology Research Group", "ESA Planetary Analogue Expeditions"],
    field_experiments: [
      {
        title: "Brittle Salt Crust Ground-Penetrating Radar Breakthrough Warning",
        desc: "Use forward-facing GPR to detect hollow voids and thin salt crusts to prevent rover wheel breakthrough into acid brines."
      },
      {
        title: "Hydrothermal Sulfur Chimney Coring & Gas Sniffing",
        desc: "Extract mineral cores from active hydrothermal mineral chimneys while sampling escaping volatile gas streams."
      },
      {
        title: "High Ambient Temperature Thermal Radiator Stress Test",
        desc: "Operate rover systems in +45°C ambient air to evaluate radiator thermal rejection limits without air-conditioning."
      },
      {
        title: "Corrosive Acidic Soil Exposure & Mechanical Seal Inspection",
        desc: "Expose chassis drive motors to saturated hyper-saline brines and acid dust to measure corrosion rates over 100 operating hours."
      }
    ]
  },

  "Craters of the Moon, Idaho, USA": {
    terrain_desc: "Young flood basalt lava plains, cinder cones, spatter cones, fissure eruptions, and vesicular basalt crusts.",
    subsystems_tested: [
      "Flood basalt plain high-speed autonomous driving",
      "Rough vesicular lava wheel cleat traction and rolling resistance",
      "Microwave sintering of volcanic tephra regolith simulants",
      "Apollo LRV and Artemis LTV baseline driving dynamics"
    ],
    tested_rovers: ["Apollo 14 Astronaut Geology Field Training", "NASA FINESSE Project", "NASA SSERVI Research Teams"],
    field_experiments: [
      {
        title: "High-Speed Autonomous Cruising over Flat Basalt Plains",
        desc: "Drive test rover at speeds up to 15 km/h over undulating basalt lava plains to test high-speed visual odometry tracking."
      },
      {
        title: "Vesicular Basalt Sharp Rim Wheel Durability Trial",
        desc: "Run 20 km over jagged vesicular pahoehoe lava to test wear patterns on compliant spring-mesh titanium tires."
      },
      {
        title: "Volcanic Ash & Cinder Sintering Feedstock Collection",
        desc: "Excavate volcanic tephra from cinder cone slopes and test automated microwave sintering into structural paving blocks."
      },
      {
        title: "Volcanic Fissure Fault Graben Crossing Protocol",
        desc: "Navigate around narrow 2-meter wide fissure cracks using autonomous edge-detection cameras."
      }
    ]
  },

  "Pilbara Craton, Australia": {
    terrain_desc: "Ancient 3.5-billion-year-old Archean crust with deeply stratified phyllosilicates, bedded chert, and fossil stromatolites.",
    subsystems_tested: [
      "Ancient stratified clay percussive coring and layer logging",
      "Micro-fossil and bio-morphology optical imager testing",
      "Iron-rich duricrust wheel wear and traction behavior",
      "Long-range remote science team tactical operational sequencing"
    ],
    tested_rovers: ["NASA / ESA Joint Astrobiology Field Workshop", "CSIRO Autonomous Systems Lab", "Mars 2020 Science Team"],
    field_experiments: [
      {
        title: "Layered Clay Horizon High-Precision Micro-Drilling",
        desc: "Extract unfragmented core samples across finely stratified phyllosilicate beds to preserve millimeter-scale sediment layers."
      },
      {
        title: "Stromatolite Micro-Texture Classification Algorithm Test",
        desc: "Validate AI-driven visual classifiers to autonomously identify biogenic conical laminar structures in ancient cherts."
      },
      {
        title: "Iron-Rich Hardpan Duricrust Coring Bit Life Test",
        desc: "Drill 20 successive boreholes into tough ironstone crust to benchmark diamond drag bit tungsten carbide tooth degradation."
      },
      {
        title: "Tactical Sample Return Cache Decision Protocol",
        desc: "Simulate Earth-based science team deliberation to select top 3 highest-priority samples from 15 candidate core locations."
      }
    ]
  },

  "Mojave Desert (Death Valley / Amboy), USA": {
    terrain_desc: "Alluvial fan gravels, active sand dunes, salt playa basins, and volcanic cinder fields.",
    subsystems_tested: [
      "Alluvial fan gravel slip odometry and wheel torque control",
      "Active sand dune barchan slip and entrapment avoidance",
      "Day/night thermal camera navigation and rock hazard detection",
      "Curiosity / Perseverance Mars Yard flight software validation"
    ],
    tested_rovers: ["NASA JPL Mars Yard Field Testing", "Curiosity (MSL) Earth Testbed", "NASA FIDO Rover"],
    field_experiments: [
      {
        title: "Alluvial Fan Cobble Field Traversal & Rocker-Bogie Articulation",
        desc: "Cross dense 30-cm boulder fields to verify rocker-bogie differential arm motion and prevent chassis underbelly high-centering."
      },
      {
        title: "Loose Dune Crest Sand Trapping Recovery Maneuvers",
        desc: "Intentionally embed rover wheels in loose dune sand and test automated crab-walking and independent wheel wiggling escape maneuvers."
      },
      {
        title: "Thermal Infrared Radiometer Nighttime Rock Density Mapping",
        desc: "Measure thermal inertia of desert rocks after sunset to calibrate remote estimation of boulder distributions."
      },
      {
        title: "Stereo Vision Glare Compensation under Harsh Sun",
        desc: "Calibrate camera auto-exposure and polarization filters against blinding direct desert sun glare over bright playa salts."
      }
    ]
  },

  "Iceland Volcanic Highlands (Askja / Holuhraun)": {
    terrain_desc: "Fissure eruption basalt fields, glacio-volcanic jökulhlaup flood channels, pumice sands, and rift grabens.",
    subsystems_tested: [
      "Young basalt fissure flow navigation and crevasse detection",
      "Pumice sand low-density wheel sinkage dynamics",
      "Glacial outburst flood channel cobble navigation",
      "Subglacial volcanic mineral spectroscopy and hydrothermal assay"
    ],
    tested_rovers: ["ESA Pangaea Field Expeditions", "NASA Field Geology Training", "DLR Space Rover Trials"],
    field_experiments: [
      {
        title: "Low-Density Pumice Ash Sinkage & Flotation Tire Benchmark",
        desc: "Measure rolling resistance and wheel sinkage in highly porous, low-density pumice tephra to test wide-profile tires."
      },
      {
        title: "Holuhraun Fresh Basalt Fissure Terrain Autonomous Crossing",
        desc: "Navigate across glassy, jagged basalt flows formed in 2014-2015 to test obstacle clearance over pristine volcanic crust."
      },
      {
        title: "Jökulhlaup Outflow Channel Sediment Profiling",
        desc: "Survey catastrophic glacial flood gravels and boulder imbrications to model catastrophic planetary outflow channels."
      },
      {
        title: "Volcanic Fissure Gas Sniffing & Thermal Gradient Mapping",
        desc: "Trace low-temperature steaming fumarole fissures using thermal imaging cameras to identify subsurface warmth zones."
      }
    ]
  },

  "Namib Desert Sand Sea, Namibia": {
    terrain_desc: "Gigantic linear and star dunes, active slip faces, hyper-arid aeolian wind corridors, and interdune gravel flats.",
    subsystems_tested: [
      "Large-scale sand dune crest crossing and slip-face navigation",
      "Aeolian sand transport modeling and wheel abrasion",
      "Long-distance autonomous dead reckoning across featureless dunes",
      "High-temperature solar array thermal management"
    ],
    tested_rovers: ["ESA Desert Mars Analog Studies", "DLR Desert Rover Campaigns", "South African Space Agency Field Tests"],
    field_experiments: [
      {
        title: "30° Sand Dune Slip-Face Approach & Controlled Turnaround",
        desc: "Approach active sand dune avalanche slip face, detect sudden slope failure, and execute automated 180° retreat maneuver."
      },
      {
        title: "Featureless Dune Field Visual Odometry Drift Quantification",
        desc: "Drive 3 km across repetitive sand ripples to measure cumulative visual odometry drift and benchmark corrective sun sensor updates."
      },
      {
        title: "Windblown Quartz Sand Wheel Abrasion & Seal Ingress Test",
        desc: "Subject rotating wheel bearings to high-velocity desert sandstorm winds to test labyrinth seal particulate exclusion."
      },
      {
        title: "Interdune Gravel Corridor High-Efficiency Transit Run",
        desc: "Map hard-packed interdune corridors to execute high-speed transit runs between scientific sampling targets."
      }
    ]
  },

  "Zzyzx / Soda Lake, California, USA": {
    terrain_desc: "Evaporite playa lake basin, laminated mudstones, saline crusts, and ancient desiccated lakebed sediments.",
    subsystems_tested: [
      "Evaporite mudstone percussive drill core acquisition",
      "Saline crust traction and wheel slip on slick playa surfaces",
      "Raman & APXS spectrometer calibration against gypsum and halite",
      "Curiosity Yellowknife Bay mudstone operational rehearsal"
    ],
    tested_rovers: ["NASA MSL Yellowknife Bay Analogue Trials", "NASA FIDO Rover Operations", "USGS Desert Geological Surveys"],
    field_experiments: [
      {
        title: "Delicate Laminated Mudstone Low-Vibration Coring Protocol",
        desc: "Drill soft, clay-bearing lacustrine mudstone to prevent core fracturing and ensure recovery of pristine rock powder."
      },
      {
        title: "Moist Subsurface Playa Salt Crust Wheel Traction Calibration",
        desc: "Drive across thin dry salt crust over damp subsurface clay to measure wheel slip and calibrate traction control algorithms."
      },
      {
        title: "Halite & Sulfate Mineral Phase X-Ray Diffraction Assay",
        desc: "Deliver drilled powder to internal instrument testbed and verify quantitative identification of trace evaporite salts."
      },
      {
        title: "Simulated Planetary Ground Station Remote Teleoperation Shift",
        desc: "Operate rover under realistic 20-minute command uplink delay, requiring rover to execute entire diurnal plan autonomously."
      }
    ]
  }
};

function getEarthAnalogueComparison(targetSite, earthSite, matchScore, rankIdx = 0) {
  if (!targetSite) return null;
  const isMars = targetSite.body === 'mars';
  const targetBodyUpper = isMars ? 'MARS' : 'MOON';
  
  // Default earth site fallback if missing
  const earth = earthSite || {
    name: 'Devon Island HMP, Canada',
    body: 'earth',
    features: { temp: -16, press: 1010, uv: 320, elev: 1.8, grain: 0.4, slope: 16 },
    desc: 'Polar desert impact crater analogue.'
  };

  const score = matchScore !== undefined ? matchScore : 80;
  const tFeats = targetSite.features || {};
  const eFeats = earth.features || {};

  const slopeT = +(tFeats.slope || 12).toFixed(1);
  const slopeE = +(eFeats.slope || 10).toFixed(1);
  const slopeDelta = Math.abs(slopeT - slopeE).toFixed(1);

  const grainT = +(tFeats.grain || 0.2).toFixed(2);
  const grainE = +(eFeats.grain || 0.3).toFixed(2);

  const pressT = +(tFeats.press !== undefined ? tFeats.press : (isMars ? 6.1 : 0)).toFixed(1);
  const pressE = +(eFeats.press || 1000).toFixed(1);
  const pressDelta = Math.abs(pressT - pressE).toFixed(1);

  const tempT = +(tFeats.temp || -60).toFixed(1);
  const tempE = +(eFeats.temp || 15).toFixed(1);
  const tempDelta = Math.abs(tempT - tempE).toFixed(1);

  // Compute terrain difficulty fidelity score
  const slopeDiffPenalty = Math.min(25, slopeDelta * 1.8);
  const grainDiffPenalty = Math.min(15, Math.abs(grainT - grainE) * 20);
  const terrainFidelityScore = Math.max(55, Math.min(98, Math.round(score - slopeDiffPenalty * 0.3 - grainDiffPenalty * 0.2)));

  // Retrieve bespoke analogue profile if cataloged, or construct intelligent baseline
  const profile = EARTH_ANALOGUE_MISSION_PROFILES[earth.name] || {
    terrain_desc: earth.desc || 'Terrestrial planetary surface simulation terrain.',
    subsystems_tested: [
      'Wheel grouser traction and slope climbing stability',
      'Autonomous visual odometry and stereo hazard avoidance',
      'Percussive rock core drilling and sample caching',
      'Instrument payload calibration on analogue minerals'
    ],
    tested_rovers: ['NASA / ESA Planetary Testbed Rovers', 'Autonomous Exploration Prototypes'],
    field_experiments: [
      {
        title: 'Mobility & Incline Traction Slope Benchmark',
        desc: 'Execute incline climb on analogue slopes to measure wheel slip and calibrate torque control limits.'
      },
      {
        title: 'Autonomous Navigation & Obstacle Avoidance Run',
        desc: 'Drive 500 meters autonomously across rock fields using stereo vision hazard detection.'
      },
      {
        title: 'Rock Core Drilling & Caching Verification',
        desc: 'Drill 8 cm cylindrical core sample into analogue bedrock and verify hermetic sample seal integrity.'
      },
      {
        title: 'Astronaut EVA Traverse & Sample Collection Ergonomics',
        desc: 'Perform simulated astronaut spacewalk in pressurized suit simulators to validate field geology tools.'
      }
    ]
  };

  // Determine slope classification match
  let slopeAnalysis = '';
  if (slopeDelta <= 3) {
    slopeAnalysis = `Exceptional slope angle fidelity (Δ${slopeDelta}°). Earth analogue incline (${slopeE}°) closely matches target ${targetSite.name} slope (${slopeT}°), allowing direct calibration of wheel climb torque and center-of-gravity rollover limits.`;
  } else if (slopeT > slopeE) {
    slopeAnalysis = `Target ${targetSite.name} terrain is steeper (${slopeT}° vs ${slopeE}°). Earth trials at ${earth.name} test baseline traction, but mission planners must introduce artificial slope ramps or supplemental steep tests to validate high-incline climbing.`;
  } else {
    slopeAnalysis = `Earth analogue features steeper inclines (${slopeE}° vs ${slopeT}°). Testing here provides a conservative 'over-test' margin, ensuring the flight rover will handle target terrain with ample motor torque reserve.`;
  }

  // Determine grain mechanics match
  let grainAnalysis = '';
  if (Math.abs(grainT - grainE) <= 0.15) {
    grainAnalysis = `Matching regolith grain diameter (${grainT} mm target vs ${grainE} mm Earth). Excellent proxy for evaluating wheel grouser bite, drawbar pull, and sinkage resistance.`;
  } else {
    grainAnalysis = `Grain size disparity (${grainT} mm target vs ${grainE} mm Earth). Soil shear strength differs; mission engineers must account for different wheel compaction and slip dynamics during field trials.`;
  }

  // Similarities: What matches and can be realistically tested on Earth
  const similarities = [
    {
      category: 'Terrain Difficulty & Geomorphological Analogy',
      title: `${targetSite.name} (${targetBodyUpper}) ↔ ${earth.name}`,
      desc: `Geomorphological scenario match (${score}% fidelity): ${earth.strong || profile.terrain_desc}. ${slopeAnalysis}`
    },
    {
      category: 'Regolith Granulometry & Wheel Contact Physics',
      title: `Surface Particulate Dynamics (${grainT} mm vs ${grainE} mm)`,
      desc: `${grainAnalysis} Allows mission engineers to measure wheel sinkage and calibrate autonomous traction-control software under realistic soil resistance.`
    },
    {
      category: 'Rover Subsystem Validation Capabilities',
      title: 'Directly Testable Flight Subsystems on Earth',
      desc: `Testing at ${earth.name} validates: ${profile.subsystems_tested.join('; ')}.`
    },
    {
      category: 'Pre-Mission Field Simulation Heritage',
      title: 'Historical & Proposed Mission Testing Heritage',
      desc: `Utilized by planetary exploration campaigns (${profile.tested_rovers.join(', ')}) to practice tactical drive sequencing and instrument operations before launch.`
    }
  ];

  // Unmatched: Critical physical discrepancies & engineering workarounds
  const unmatched = [
    {
      category: 'Gravitational Disparity (1.0g Earth vs Lower Planetary Gravity)',
      title: `Gravity Delta: 1.00g Earth vs ${isMars ? '0.38g Mars' : '0.17g Moon'}`,
      severity: 'Extreme',
      desc: `On Earth, the rover exerts ${isMars ? '2.6×' : '6.0×'} more downward weight than on ${targetBodyUpper}, artificially increasing wheel sinkage and motor strain. 

ENGINEERING WORKAROUND: In Earth field trials at ${earth.name}, teams deploy lightweight surrogate rovers (e.g., NASA's 'Scarecrow' testbed) or crane-tethered vertical offloading rigs to reproduce the exact planetary ground pressure.`
    },
    {
      category: 'Atmospheric Pressure Void & Thermal Convection Barrier',
      title: `Atmospheric Disparity: ${pressE} mbar Earth vs ${pressT} mbar ${targetBodyUpper}`,
      severity: 'Extreme',
      desc: `Earth's dense air allows convective motor cooling, aerodynamic parachute drag, and sound propagation. ${targetBodyUpper}'s ${pressT} mbar environment allows zero convective cooling and instant volatile sublimation. 

ENGINEERING WORKAROUND: Earth analogue trials validate mechanical kinematics and navigation algorithms; thermal dissipation and vacuum lubrications are certified separately in Thermal-Vacuum (TVAC) chambers.`
    },
    {
      category: 'Thermal Extremes & Diurnal Shock',
      title: `Thermal Delta: ${tempE}°C Earth vs ${tempT}°C ${targetBodyUpper} (Δ${tempDelta}°C)`,
      severity: 'High',
      desc: `Ambient temperatures differ by ${tempDelta}°C. ${targetBodyUpper} endures cryogenic shadows (${isMars ? '-125°C winter chill' : '-150°C to -240°C lunar night'}), whereas ${earth.name} provides relatively mild terrestrial conditions. 

ENGINEERING WORKAROUND: Rover gearboxes and electronics tested at ${earth.name} must be pre-qualified in cryogenic liquid-nitrogen soaks to prevent cold-embrittlement of cables and gears.`
    },
    {
      category: 'Soil Moisture & Electrostatic State',
      title: 'Atmospheric Humidity vs Electrostatic Vacuum Regolith',
      severity: 'Medium',
      desc: `Earth soils possess ambient moisture films creating capillary cohesion. ${targetBodyUpper} regolith is bone-dry, electrostatically charged, and consists of razor-sharp unweathered impact shards. 

ENGINEERING WORKAROUND: Field tests establish macro-scale obstacle traversal; fine electrostatic dust seal abrasion is tested with dry lunar/Martian simulant in sealed nitrogen chambers.`
    }
  ];

  // Rover compatibility telemetry
  const roverScore = Math.max(60, Math.min(96, Math.round(terrainFidelityScore * 0.95 + (slopeDelta <= 5 ? 5 : -5))));
  const roverCompatibility = {
    score: roverScore,
    status: roverScore >= 85 ? `High Compatibility (${roverScore}%)` : `Moderate Testbed (${roverScore}%)`,
    terrain_type: `${targetSite.name}: ${slopeT}° slope, ${grainT} mm grain | ${earth.name}: ${slopeE}° slope, ${grainE} mm grain`,
    max_slope: `${slopeT}° (${targetBodyUpper}) vs ${slopeE}° (${earth.name}) · Δ${slopeDelta}°`,
    chassis_recommendation: isMars ? '6-wheel Rocker-Bogie with titanium suspension and machined aluminum grousers' : '4-wheel / 6-wheel compliant titanium mesh spring wheels',
    locomotion: `Tested on ${earth.name} soil: ${grainAnalysis.split('.')[0]}`,
    subsystems_tested: profile.subsystems_tested,
    power_system: isMars ? 'MMRTG (Plutonium-238) or Solar with dust-mitigation clearing' : 'Solar arrays with regenerative fuel cells / nuclear battery for night',
    comm_latency: isMars ? '4 to 21 min one-way (Requires full autonomous visual odometry on rover)' : '1.3 sec one-way (Near-realtime teleoperation feasible)',
    compatible_rovers: profile.tested_rovers,
    nav_challenges: `${isMars ? 'Martian sand ripples & boulder fields' : 'Steep crater rim scarps & deep shadows'}. On Earth at ${earth.name}, testing focuses on: ${profile.field_experiments[1].desc}`
  };

  // Pre-mission Earth field experiments plan
  const preMissionExperiments = {
    test_fidelity_score: score,
    test_tier: score >= 85 ? 'Primary High-Fidelity Analogue Testbed' : score >= 70 ? 'Process-Specific Subsystem Testbed' : 'Boundary Stress-Test Scenario',
    primary_objective: `Execute risk-reduction validation trials on Earth at ${earth.name} to certify rover locomotion, autonomous navigation, and drilling tools prior to ${targetBodyUpper} deployment to ${targetSite.name}.`,
    subsystems_validated: profile.subsystems_tested,
    protocols: profile.field_experiments
  };

  return {
    target: targetSite,
    analogue: earth,
    match_score: score,
    rank: rankIdx + 1,
    pressure_delta_mbar: pressDelta,
    quick_review: {
      analogue_title: `${earth.name} (${score}% Match · Rank #${rankIdx + 1})`,
      similarities_brief: `Scenario match: ${earth.strong || profile.terrain_desc}. Slope incline within Δ${slopeDelta}° (${slopeT}° vs ${slopeE}°); ideal for validating wheel traction and core drilling.`,
      unmatched_brief: `Gravity disparity (1.0g vs ${isMars ? '0.38g' : '0.17g'}) requires lightweight surrogate testbed; ${pressDelta} mbar pressure delta requires separate TVAC thermal testing.`,
      rover_score: roverScore,
      rover_status: roverScore >= 85 ? `🟢 Optimal Testbed (${roverScore}%)` : `🟡 Moderate Testbed (${roverScore}%)`,
      rover_brief: `Validates ${profile.subsystems_tested[0].toLowerCase()} on realistic ${slopeE}° terrain before flight.`,
      test_badge: score >= 85 ? '🧪 High Simulation Fidelity' : '🧪 Targeted Subsystem Test',
      test_brief: `Recommended Earth trials: ${profile.field_experiments[0].title} & ${profile.field_experiments[1].title}.`
    },
    detailed_comparison: {
      similarities,
      unmatched,
      rover_compatibility: roverCompatibility,
      pre_mission_experiments: preMissionExperiments
    }
  };
}

if (typeof window !== 'undefined') {
  window.ARGAL_FEATURES = ARGAL_FEATURES;
  window.ARGAL_SITES = ARGAL_SITES;
  window.TERRAIN_REGIMES = TERRAIN_REGIMES;
  window.classifyTerrainRegime = classifyTerrainRegime;
  window.findNearestBenchmarkSite = findNearestBenchmarkSite;
  window.samplePlanetaryTelemetry = samplePlanetaryTelemetry;
  window.computeLocalMatches = computeLocalMatches;
  window.EARTH_ANALOGUE_MISSION_PROFILES = EARTH_ANALOGUE_MISSION_PROFILES;
  window.getEarthAnalogueComparison = getEarthAnalogueComparison;
} else if (typeof globalThis !== 'undefined') {
  globalThis.ARGAL_FEATURES = ARGAL_FEATURES;
  globalThis.ARGAL_SITES = ARGAL_SITES;
  globalThis.TERRAIN_REGIMES = TERRAIN_REGIMES;
  globalThis.classifyTerrainRegime = classifyTerrainRegime;
  globalThis.findNearestBenchmarkSite = findNearestBenchmarkSite;
  globalThis.samplePlanetaryTelemetry = samplePlanetaryTelemetry;
  globalThis.computeLocalMatches = computeLocalMatches;
  globalThis.EARTH_ANALOGUE_MISSION_PROFILES = EARTH_ANALOGUE_MISSION_PROFILES;
  globalThis.getEarthAnalogueComparison = getEarthAnalogueComparison;
}