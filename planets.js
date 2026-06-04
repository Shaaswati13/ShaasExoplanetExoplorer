// Exoplanet Explorer Challenge - Master Exoplanet Database
// Contains a pool of 12 exoplanets. The game selects 7 randomly at the start of each session.

const EXOPLANETS_DATABASE = [
  {
    id: "kepler452b",
    name: "Kepler-452b",
    tagline: "Earth's Older Cousin",
    distance: "1,402 Light Years",
    temperature: "-8°C (Average)",
    starType: "G2V Yellow Dwarf (Like our Sun)",
    habitability: "High Candidate (Zone Active)",
    visualType: "earth-cousin",
    facts: [
      "Often called 'Earth's Cousin' because of its similar size, orbit, and solar host.",
      "It is about 60% larger than Earth in diameter, making it a 'Super-Earth'.",
      "Its year lasts 385 days, closely matching Earth's own orbital cycle.",
      "Its host star is 6 billion years old—1.5 billion years older than our Sun."
    ],
    hint: "It orbits a star very similar to our Sun and is frequently referred to as Earth's older cousin.",
    themeColor: "#4E87B2"
  },
  {
    id: "proximab",
    name: "Proxima Centauri b",
    tagline: "Our Closest Galactic Neighbor",
    distance: "4.2 Light Years",
    temperature: "-39°C (Without atmosphere)",
    starType: "M-type Red Dwarf (Proxima Centauri)",
    habitability: "Moderate Candidate (Stellar Flare Risk)",
    visualType: "red-dwarf-rock",
    facts: [
      "The closest known exoplanet to Earth, located in the Alpha Centauri system.",
      "It is tidally locked, meaning one side permanently faces its star in eternal daylight.",
      "Orbits very close to its star, completing a full revolution in just 11.2 Earth days.",
      "Subject to intense ultraviolet radiation and solar flares from its active red dwarf host."
    ],
    hint: "Think about the planet orbiting the nearest star to our Sun.",
    themeColor: "#D65A31"
  },
  {
    id: "trappist1e",
    name: "TRAPPIST-1e",
    tagline: "The Rocky Oasis",
    distance: "40 Light Years",
    temperature: "-22°C (Average)",
    starType: "M-type Ultra-Cool Red Dwarf",
    habitability: "Exceptional Candidate (Rocky & Liquid Water Potential)",
    visualType: "rocky-oasis",
    facts: [
      "One of seven Earth-sized rocky planets orbiting the ultra-cool red dwarf star TRAPPIST-1.",
      "Considered one of the most promising candidates for liquid water and atmospheres.",
      "Its density suggests a solid rocky composition, very similar to Earth's core and mantle.",
      "The planets in this system are so close that you could see neighboring worlds in the sky."
    ],
    hint: "It is the fourth rocky world in a famous seven-planet system orbiting an ultra-cool red dwarf.",
    themeColor: "#8E5F3B"
  },
  {
    id: "k218b",
    name: "K2-18b",
    tagline: "The Hycean Water World",
    distance: "124 Light Years",
    temperature: "-73°C to 47°C",
    starType: "M-type Red Dwarf",
    habitability: "Potential Ocean World (Thick Atmosphere)",
    visualType: "hycean-ocean",
    facts: [
      "Classified as a 'Hycean' planet—a world covered in liquid oceans under a hydrogen atmosphere.",
      "JWST detected carbon-bearing molecules, including methane and carbon dioxide, in its air.",
      "It is about 8.6 times more massive than Earth, sitting between Earth and Neptune.",
      "Its atmosphere contains vapor clouds, indicating a possible active water cycle."
    ],
    hint: "A sub-Neptune 'Hycean' planet where water vapor and carbon-bearing molecules were detected.",
    themeColor: "#00ADB5"
  },
  {
    id: "kepler22b",
    name: "Kepler-22b",
    tagline: "The First Habitable Candidate",
    distance: "635 Light Years",
    temperature: "22°C (Balanced Greenhouse)",
    starType: "G-type Main Sequence",
    habitability: "Promising Candidate (Water/Gas Hybrid)",
    visualType: "water-world",
    facts: [
      "The first planet discovered by the Kepler Space Telescope inside a star's habitable zone.",
      "It is 2.4 times Earth's radius, and could be a rocky core covered by a massive ocean.",
      "Orbits its Sun-like star in 290 days, very similar to Earth's orbit.",
      "Its average surface temperature is a comfortable 22°C if it has a greenhouse effect."
    ],
    hint: "The first Kepler discovery in a habitable zone, with a pleasant theoretical temperature of 22°C.",
    themeColor: "#3F72AF"
  },
  {
    id: "hd189733b",
    name: "HD 189733 b",
    tagline: "The Glass Rain Inferno",
    distance: "64.5 Light Years",
    temperature: "930°C (Extremely Hot)",
    starType: "K-type Orange Dwarf",
    habitability: "Extremely Hostile (Hot Jupiter)",
    visualType: "glass-rain",
    facts: [
      "A 'Hot Jupiter' gas giant orbiting extremely close to its parent star.",
      "Its atmosphere is filled with silicate particles, which condense into liquid glass.",
      "Winds sweep across its surface at 5,400 mph (Mach 7), blowing glass rain sideways.",
      "Its beautiful deep cobalt blue color hides a raging, molten storm environment."
    ],
    hint: "A gorgeous blue gas giant where winds blow glass rain sideways at supersonic speeds.",
    themeColor: "#0F4C81"
  },
  {
    id: "cancri55e",
    name: "55 Cancri e",
    tagline: "The Diamond Core",
    distance: "41 Light Years",
    temperature: "2,400°C (Molten Surface)",
    starType: "G-type Yellow Dwarf (Binary)",
    habitability: "Zero Probability (Lava World)",
    visualType: "lava-world",
    facts: [
      "A super-Earth so close to its star that its year lasts only 18 Earth hours.",
      "The surface is covered in oceans of flowing lava and molten rock due to extreme heat.",
      "Rich in carbon; scientists estimate up to a third of its mass could be pure diamond.",
      "Tidally locked, creating a permanent day side of lava and a night side of hardened crust."
    ],
    hint: "A volcanic super-Earth orbiting its star in 18 hours, believed to be rich in carbon and diamonds.",
    themeColor: "#FF4A4A"
  },
  {
    id: "wasp12b",
    name: "WASP-12b",
    tagline: "The Egg-Shaped Darkness",
    distance: "1,200 Light Years",
    temperature: "2,210°C (Scorching)",
    starType: "G-type Yellow Dwarf (WASP-12)",
    habitability: "Zero Probability (Molten Gas Giant)",
    visualType: "lava-world",
    facts: [
      "Distorted into an egg shape by extreme tidal forces of its nearby host star.",
      "It absorbs 94% of incoming light, making it darker than fresh asphalt.",
      "Its host star is actively stripping away its atmosphere, slowly eating it.",
      "Orbits its star at such close range that its year lasts only 24 Earth hours."
    ],
    hint: "A distorted, pitch-black egg-shaped world being slowly consumed by its host star's gravity.",
    themeColor: "#D32F2F"
  },
  {
    id: "gj504b",
    name: "GJ 504b",
    tagline: "The Pink Giant",
    distance: "57 Light Years",
    temperature: "237°C (Radiant Heat)",
    starType: "G-type Yellow Dwarf (59 Virginis)",
    habitability: "Low Probability (Gas Giant)",
    visualType: "pink-giant",
    facts: [
      "Glows with a beautiful, dark cherry-blossom pink color from its youth.",
      "Orbits its Sun-like star at a distance nine times greater than Jupiter orbits our Sun.",
      "It is several times more massive than Jupiter, yet is still relatively young.",
      "Its unique magenta hue is a result of heat left over from its formation."
    ],
    hint: "A youthful giant planet that glows with a distinct pink magenta heat signature.",
    themeColor: "#E040FB"
  },
  {
    id: "toi700d",
    name: "TOI-700 d",
    tagline: "The Rocky Red Dwarf Zone",
    distance: "101 Light Years",
    temperature: "-3°C (Chilly)",
    starType: "M-type Red Dwarf (TOI-700)",
    habitability: "High Candidate (Habitable Zone Rocky)",
    visualType: "rocky-oasis",
    facts: [
      "The first Earth-sized planet discovered by NASA's TESS mission in a star's habitable zone.",
      "Receives about 86% of the energy from its star that Earth receives from the Sun.",
      "It has a solid rocky composition and orbits its red dwarf star in 37 Earth days.",
      "No stellar flares have been detected from its host star, enhancing habitability."
    ],
    hint: "A rocky, Earth-sized candidate discovered by NASA's TESS mission in a quiet red dwarf system.",
    themeColor: "#8D6E63"
  },
  {
    id: "gliese581g",
    name: "Gliese 581g",
    tagline: "The Twilight Zone",
    distance: "20 Light Years",
    temperature: "-12°C (Average)",
    starType: "M-type Red Dwarf (Gliese 581)",
    habitability: "High Candidate (Tidally Locked)",
    visualType: "earth-cousin",
    facts: [
      "One of the earliest candidate planets discovered in a red dwarf's habitable zone.",
      "Tidally locked, creating an eternal frozen night side and an eternal scorched day side.",
      "A narrow twilight band between day and night sides could support liquid water.",
      "Its close proximity of 20 light years makes it a prime candidate for future probes."
    ],
    hint: "A red dwarf planet with an eternal twilight zone where water could remain liquid.",
    themeColor: "#43A047"
  },
  {
    id: "draugr",
    name: "PSR B1257+12 b (Draugr)",
    tagline: "The Pulsar Zombie World",
    distance: "2,300 Light Years",
    temperature: "-100°C (Frozen Radiated)",
    starType: "Dead Neutron Star (Pulsar)",
    habitability: "Zero Probability (Dead Radiated)",
    visualType: "pulsar-zombie",
    facts: [
      "One of the first exoplanets ever discovered, orbiting a spinning neutron star.",
      "Bathed in a continuous, lethal shower of high-energy X-ray radiation.",
      "It is extremely low mass, about twice the mass of Earth's Moon.",
      "Orbits its pulsar host alongside two other zombie planets in a dead solar system."
    ],
    hint: "A ghost-like world orbiting a dead spinning pulsar star under lethal radiation beams.",
    themeColor: "#7E57C2"
  }
];
