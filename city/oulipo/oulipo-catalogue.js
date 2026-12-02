// Authentic Oulipo SCION Catalogue (25 Screening Films, 17 Ouxpo Workshops, 43 SCION Prompts)
// Compiled from https://hartswf0.github.io/bolas/paeleo/scion/oulipo/ and ./screening/
// Zero-emoji pure ES module shared across /city/oulipo/, /city/atlantis/, and Make-Photo City worlds.

export const OULIPO_BASE_URL = "https://hartswf0.github.io/bolas/paeleo/scion/oulipo";

export const KNIGHTS_TOUR_3X4 = Object.freeze([11, 23, 31, 12, 24, 32, 13, 21, 33, 14, 22, 34]);

export const KNIGHTS_TOUR_ROOMS = Object.freeze([
  { step: 1, addr: 11, code: "r1c1", row: 1, col: 1, program: "Entrance Vestibule", seedObject: "Sealed Envelope" },
  { step: 2, addr: 23, code: "r2c3", row: 2, col: 3, program: "Bell Gallery", seedObject: "Station Bell" },
  { step: 3, addr: 31, code: "r3c1", row: 3, col: 1, program: "Ticket Guichet", seedObject: "Stamped Ledger" },
  { step: 4, addr: 12, code: "r1c2", row: 1, col: 2, program: "Reading Alcove", seedObject: "Opened Seal" },
  { step: 5, addr: 24, code: "r2c4", row: 2, col: 4, program: "Projection Booth", seedObject: "35mm Leader" },
  { step: 6, addr: 32, code: "r3c2", row: 3, col: 2, program: "Waiting Bench", seedObject: "Brass Key on Bench" },
  { step: 7, addr: 13, code: "r1c3", row: 1, col: 3, program: "Sound Darkroom", seedObject: "Optical Track A/B" },
  { step: 8, addr: 21, code: "r2c1", row: 2, col: 1, program: "Archive Vault", seedObject: "Hashed Shot Pool" },
  { step: 9, addr: 33, code: "r3c3", row: 3, col: 3, program: "Service Threshold", seedObject: "Closed Service Door" },
  { step: 10, addr: 14, code: "r1c4", row: 1, col: 4, program: "Critic Loggia", seedObject: "Blind Verdict Card" },
  { step: 11, addr: 22, code: "r2c2", row: 2, col: 2, program: "Hinge Court", seedObject: "Palindrome Mirror" },
  { step: 12, addr: 34, code: "r3c4", row: 3, col: 4, program: "Departure Quay", seedObject: "Exit Sightline" }
]);

export function parseGridAddress(addr) {
  if (typeof addr === "number" && Number.isFinite(addr)) {
    const n = Math.trunc(addr);
    const row = Math.trunc(n / 10);
    const col = n % 10;
    if (row >= 1 && row <= 3 && col >= 1 && col <= 4) {
      return { row, col, addr: row * 10 + col };
    }
    return null;
  }
  if (typeof addr === "string") {
    const s = addr.trim().toLowerCase();
    const rc = /^r([1-3])c([1-4])$/.exec(s);
    if (rc) {
      const row = Number(rc[1]);
      const col = Number(rc[2]);
      return { row, col, addr: row * 10 + col };
    }
    if (/^[1-3][1-4]$/.test(s)) {
      const n = Number(s);
      return { row: Math.trunc(n / 10), col: n % 10, addr: n };
    }
    return null;
  }
  if (Array.isArray(addr) && addr.length >= 2) {
    const row = Math.trunc(Number(addr[0]));
    const col = Math.trunc(Number(addr[1]));
    if (row >= 1 && row <= 3 && col >= 1 && col <= 4) {
      return { row, col, addr: row * 10 + col };
    }
    return null;
  }
  if (addr && typeof addr === "object") {
    const row = Math.trunc(Number(addr.row ?? addr.r));
    const col = Math.trunc(Number(addr.col ?? addr.c));
    if (row >= 1 && row <= 3 && col >= 1 && col <= 4) {
      return { row, col, addr: row * 10 + col };
    }
  }
  return null;
}

export function isLegalKnightMove(fromAddr, toAddr) {
  const a = parseGridAddress(fromAddr);
  const b = parseGridAddress(toAddr);
  if (!a || !b) return false;
  const dr = Math.abs(a.row - b.row);
  const dc = Math.abs(a.col - b.col);
  return (dr === 1 && dc === 2) || (dr === 2 && dc === 1);
}

export function validateKnightsTour(sequence = KNIGHTS_TOUR_3X4) {
  if (!Array.isArray(sequence) || sequence.length === 0) {
    return { valid: false, complete: false, reason: "empty-sequence", stepIndex: 0 };
  }
  const seen = new Set();
  for (let i = 0; i < sequence.length; i++) {
    const parsed = parseGridAddress(sequence[i]);
    if (!parsed) {
      return { valid: false, complete: false, reason: "invalid-address", stepIndex: i };
    }
    if (seen.has(parsed.addr)) {
      return { valid: false, complete: false, reason: "repeated-room", stepIndex: i, addr: parsed.addr };
    }
    if (i > 0 && !isLegalKnightMove(sequence[i - 1], parsed.addr)) {
      return { valid: false, complete: false, reason: "illegal-knight-move", stepIndex: i, from: sequence[i - 1], to: parsed.addr };
    }
    seen.add(parsed.addr);
  }
  const first = parseGridAddress(sequence[0]);
  const last = parseGridAddress(sequence[sequence.length - 1]);
  const complete = sequence.length === 12 && first.addr === 11 && last.addr === 34;
  return { valid: true, complete, visitedCount: seen.size, reason: complete ? "complete-tour" : "valid-partial" };
}

export const OULIPO_FILMS = [
  {
    "id": "la-machine-a-tuer-le-temps",
    "slug": "la-machine-a-tuer-le-temps",
    "title": "La Machine à tuer le temps",
    "workshop": "Oucipo",
    "family": "Cinema",
    "byline": "Oucipo and Raymond Queneau - c. 1974",
    "year": 1974,
    "status": "open",
    "rule": "Fixed shot pool. Make different films from one locked inventory of shots.",
    "materialHeader": "How it was made - 12 foraged sources",
    "material": "A drawn red spiral notebook, animated frame by frame, holds eight photographs Jack Delano took at Chicago's Union Station in 1943, foraged from the Library of Congress (FSA/OWI, no known restrictions) and frozen as one hashed pool. Cut A plays them in pool order; the prints are lifted, re-slotted and re-numbered in red pencil, and cut B plays the same prints reordered and retimed. Room air (Wreckless, 1935) and a whi",
    "criticSummary": "Review: the rights reviewer passed it; the critic did not. No fresh viewer has tested whether the second order reads as an illicit handoff, the porter's frontal portrait reads as a portrait rather than a look-out, and the notebook's paper, cover and handwriting are generated in code rather than photographed.",
    "segment": [
      20.1,
      32.1
    ],
    "duration": "1:07",
    "durationSec": 67,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/la-machine-a-tuer-le-temps.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/la-machine-a-tuer-le-temps.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/la-machine-a-tuer-le-temps/index.html",
    "atlantisPoemIndex": 2,
    "atlantisPoemId": "P02"
  },
  {
    "id": "un-homme-qui-dort",
    "slug": "un-homme-qui-dort",
    "title": "Un homme qui dort",
    "workshop": "Oulipo",
    "family": "Cinema",
    "byline": "Georges Perec and Bernard Queysanne - 1974 release",
    "year": 1974,
    "status": "open",
    "rule": "Second-person voice. Let a voice say \"you\" while the image observes someone else.",
    "materialHeader": "How it was made - 8 foraged sources",
    "material": "One 35-second picture is shown twice with the same five second-person captions, first ahead of each action, then behind it. Foraged: Library of Congress FSA/OWI photographs, 1935-43, public domain: Esther Bubley's boardinghouse man (probably the same sitter in two negatives) lifting his head off his hand and refusing a call, Russell Lee's wall telephone, Carl Mydans's stairwell. Sounds from Wikimedia Commons (CC BY):",
    "criticSummary": "Review: did not pass after three rounds. The seated close-ups match the reference photograph, but the stair climb reads as a cut-out sliding behind the rail, and the opening shot sits outside the reference's pale-wall, hard-shadow look.",
    "segment": [
      21.6,
      33.6
    ],
    "duration": "1:12",
    "durationSec": 72,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/un-homme-qui-dort.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/un-homme-qui-dort.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/un-homme-qui-dort/index.html",
    "atlantisPoemIndex": 7,
    "atlantisPoemId": "P07"
  },
  {
    "id": "les-lieux-dune-fugue",
    "slug": "les-lieux-dune-fugue",
    "title": "Les Lieux d'une fugue",
    "workshop": "Oulipo",
    "family": "Cinema",
    "byline": "Georges Perec - 1978",
    "year": 1978,
    "status": "passed",
    "rule": "Route and remembered time. Let present-day places carry a remembered route.",
    "materialHeader": "How it was made - 6 foraged sources",
    "material": "A 57-second cut-paper film; the story is fiction, and the first slate says so (\"récit fictif\"). Foraged: public-domain Library of Congress photographs by Carol M. Highsmith (a Columbus courthouse doorway, a Savannah riveted door, a Sacramento park bench), a 1934 Federal Theatre Project blank sheet as paper stock, Polymagou's CC BY-SA 4.0",
    "criticSummary": "Ask which location returned, where the voice seems to belong, and whether the viewer can distinguish a recollection from a claim about the visible present. Let exact chronology remain uncertain when the project declares it uncertain.",
    "segment": [
      17.1,
      29.1
    ],
    "duration": "0:57",
    "durationSec": 57,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/les-lieux-dune-fugue.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/les-lieux-dune-fugue.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/les-lieux-dune-fugue/index.html",
    "atlantisPoemIndex": 5,
    "atlantisPoemId": "P05"
  },
  {
    "id": "recits-dellis-island",
    "slug": "recits-dellis-island",
    "title": "Récits d'Ellis Island",
    "workshop": "Ouhispo",
    "family": "Cinema",
    "byline": "Robert Bober and Georges Perec - 1980",
    "year": 1980,
    "status": "passed",
    "rule": "Traces and testimony. Give a place, its records, and its witnesses distinct voices.",
    "materialHeader": "How it was made - 8 foraged sources",
    "material": "Two 25-second movements. Movement I is foraged from Wikimedia Commons: Daniel Jolivet's photographs of the disused halt at Bourré, dated by EXIF (CC BY 2.0), and a 1904 Orléans railway map from the BnF (public domain). Source cards only, no voices. Movement II puts two invented witnesses over the same platform crop. Their accounts are han",
    "criticSummary": "Ask the reviewer to point to what they saw, what each person said, and what remains unresolved. Inspect captions and context before accepting a cut that combines different speakers or decades.",
    "segment": [
      18,
      30
    ],
    "duration": "1:00",
    "durationSec": 60,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/recits-dellis-island.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/recits-dellis-island.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/recits-dellis-island/index.html",
    "atlantisPoemIndex": 4,
    "atlantisPoemId": "P04"
  },
  {
    "id": "le-chant-du-styrene",
    "slug": "le-chant-du-styrene",
    "title": "Le Chant du styrène",
    "workshop": "Oucipo",
    "family": "Cinema",
    "byline": "Alain Resnais and Raymond Queneau - 1958",
    "year": 1958,
    "status": "near",
    "rule": "Reverse manufacture in verse. Trace a finished object back to its material with a metered voice.",
    "materialHeader": "How it was made - 4 foraged sources",
    "material": "Foraged from Wikimedia Commons: a photograph of teal injection-moulded runners and rings (Gmhofmann, CC BY-SA 4.0), cut out as puppets and, in the trees, as articulated rod pieces; mould steel (Bricetofly, CC0); a heap of orange granules (Lobkovs, CC BY-SA 3.0); an Engel injection-moulding machine recording (Work With Sounds, CC BY 3.0). Handmade: the puppetry, the declared red/amber gel on the teal plastic (no open ",
    "criticSummary": "Review: did not pass after three rounds. The melt shot shows only three of the four ring hollows, and its tag does not say the hollows themselves are constructed.",
    "segment": [
      11.4,
      23.4
    ],
    "duration": "0:38",
    "durationSec": 38,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/le-chant-du-styrene.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/le-chant-du-styrene.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/le-chant-du-styrene/index.html",
    "atlantisPoemIndex": 11,
    "atlantisPoemId": "P11"
  },
  {
    "id": "zazie-dans-le-metro",
    "slug": "zazie-dans-le-metro",
    "title": "Zazie dans le métro",
    "workshop": "Oulipo",
    "family": "Cinema",
    "byline": "Louis Malle, adapting Raymond Queneau - 1960",
    "year": 1960,
    "status": "near",
    "rule": "Visual slapstick from verbal play. Carry a verbal joke into a cut, a gesture, or the street itself.",
    "materialHeader": "How it was made - 10 foraged sources",
    "material": "The métro is on strike, so a paper girl chases the tram. A jump cut moves her about two kilometres mid-laugh, beside the tram. Her word \"Doukipudonktan\", fourteen paper teeth, falls out, stands up as a queue at the tram door, then topples into stairs to its top deck. Foraged: four Library of Congress Photochroms of Paris, c.1890-1900 (public domain), the tram cut from one; Commons paper scans (public domain/CC0). Han",
    "criticSummary": "Review: the independent critic passed it; the rights reviewer's one objection (this borrowing was unrecorded) is fixed in these credits.",
    "segment": [
      6.6,
      18.6
    ],
    "duration": "0:22",
    "durationSec": 22,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/zazie-dans-le-metro.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/zazie-dans-le-metro.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/zazie-dans-le-metro/index.html",
    "atlantisPoemIndex": 8,
    "atlantisPoemId": "P08"
  },
  {
    "id": "renzo-e-luciana",
    "slug": "renzo-e-luciana",
    "title": "Renzo e Luciana",
    "workshop": "Outrapo",
    "family": "Cinema",
    "byline": "Mario Monicelli and co-writers including Italo Calvino - 1962",
    "year": 1962,
    "status": "open",
    "rule": "Rules that choreograph a couple. Stage an ordinary relationship inside schedules, rules, and cramped space.",
    "materialHeader": "How it was made - 17 foraged sources",
    "material": "One factory lunch break played twice on one clock, staged with cut-outs. Foraged: every figure and the room are Library of Congress FSA/OWI photographs: Russell Lee's time-clock wall and tool-box pile, Marjory Collins' young woman with an apple, Arthur Siegel's seated worker (Renzo) and, from another Siegel negative, a hard-hatted worker",
    "criticSummary": "Ask what each person wanted, what prevented them, and which small action kept the relationship intact. Compare a sound-off read with the bell restored.",
    "segment": [
      21.6,
      33.6
    ],
    "duration": "1:12",
    "durationSec": 72,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/renzo-e-luciana.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/renzo-e-luciana.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/renzo-e-luciana/index.html",
    "atlantisPoemIndex": 4,
    "atlantisPoemId": "P04"
  },
  {
    "id": "monsieur-ripois",
    "slug": "monsieur-ripois",
    "title": "Monsieur Ripois",
    "workshop": "Oucipo",
    "family": "Cinema",
    "byline": "René Clément - dialogue by Raymond Queneau - 1954",
    "year": 1954,
    "status": "open",
    "rule": "Interested confession. Cut between what a speaker claims, what happened, and what a listener hears.",
    "materialHeader": "How it was made - 10 foraged sources",
    "material": "Foraged: John Vachon's 1942 photograph (Library of Congress 2017831564, public domain), cut into card pieces and articulated, with its window blinds as the shadow play's far plane, plus her gloved hand and coat sleeve from the sister frame 2017831565. Sounds are eight Wikimedia Commons recordings (public domain or CC0, one CC BY-SA): clock, old door, door handle, hinge, cupboard door (CC BY-SA 3.0, Secretlondon), kno",
    "criticSummary": "Review: the rights reviewer passed it (the film's end card should still name that recording in full); the critic did not, because the empty-box insert and the pawn receipt are code-made objects given the photograph's grain, and read as composites rather than made things.",
    "segment": [
      13.5,
      25.5
    ],
    "duration": "0:45",
    "durationSec": 45,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/monsieur-ripois.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/monsieur-ripois.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/monsieur-ripois/index.html",
    "atlantisPoemIndex": 5,
    "atlantisPoemId": "P05"
  },
  {
    "id": "la-mort-en-ce-jardin",
    "slug": "la-mort-en-ce-jardin",
    "title": "La Mort en ce jardin",
    "workshop": "Oucipo",
    "family": "Cinema",
    "byline": "Luis Buñuel and co-writers including Raymond Queneau - 1956",
    "year": 1956,
    "status": "passed",
    "rule": "Material resistance and surreal interruption. Put a group under pressure and let one strange object redirect its choices.",
    "materialHeader": "How it was made - 15 foraged sources",
    "material": "Three handmade grey card puppets, with split pins, pencilled faces, charcoal mud and sweat glints, cross a flood channel on a card plank that holds one person. The jungle is foraged: Commons photographs of buttress roots, lianas, ferns, leaves and Mekong flood water, cut with GrabCut into five parallax planes. Card fibre comes from a CC0",
    "criticSummary": "Ask where the physical danger lies, what the object changes, and when a character makes the consequential choice. Review dry staging and final mix as separate conditions.",
    "segment": [
      21.9,
      33.9
    ],
    "duration": "1:13",
    "durationSec": 73,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/la-mort-en-ce-jardin.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/la-mort-en-ce-jardin.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/la-mort-en-ce-jardin/index.html",
    "atlantisPoemIndex": 10,
    "atlantisPoemId": "P10"
  },
  {
    "id": "anemic-cinema",
    "slug": "anemic-cinema",
    "title": "Anémic cinéma",
    "workshop": "Outypopo",
    "family": "Cinema",
    "byline": "Marcel Duchamp, with Man Ray and Marc Allégret - 1926",
    "year": 1926,
    "status": "passed",
    "rule": "Rotating type and apparent depth. Alternate optical depth with words that demand to be read.",
    "materialHeader": "How it was made - 2 foraged sources",
    "material": "Handmade in code: the engraved ring discs, the title and two original French chiasmus puns in Liberation Sans Bold (SIL OFL 1.1). One plate turns through all four discs and the switches; title and still pass are static. Letters become rings, then keys, frame by frame. Every key is adapted (GrabCut cutout, recoloured, mirrored, arranged on",
    "criticSummary": "Record which disc appears to pulse in depth, where a viewer loses their reading position, and whether the switch changes how they look. Judge the effect at intended size and speed.",
    "segment": [
      7.2,
      19.2
    ],
    "duration": "0:24",
    "durationSec": 24,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/anemic-cinema.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/anemic-cinema.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/anemic-cinema/index.html",
    "atlantisPoemIndex": 9,
    "atlantisPoemId": "P09"
  },
  {
    "id": "teuf-teuf",
    "slug": "teuf-teuf",
    "title": "Teuf-Teuf",
    "workshop": "Oupeinpo",
    "family": "Animation",
    "byline": "Jean Jabely - commentary by Raymond Queneau - 1956",
    "year": 1956,
    "status": "passed",
    "rule": "Animated history of a mechanism. Show what each invention makes possible through motion and consequence.",
    "materialHeader": "How it was made - 6 foraged sources",
    "material": "An homage after Jean Jabely's Teuf-Teuf (1956): no material from that film is used and the captions are original, not Queneau's text. Foraged from Wikimedia Commons (licences read from extmetadata): the wall is \"Cueva de las manos - detalle\" (Suzko, CC BY-SA 3.0), flattened to a cream wash, its real hands printed as pale stencils; the whe",
    "criticSummary": "Ask which problem each mechanism solved and where commentary added a distinct idea. Compare the same staging with and without the commentary.",
    "segment": [
      13.2,
      25.2
    ],
    "duration": "0:44",
    "durationSec": 44,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/teuf-teuf.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/teuf-teuf.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/teuf-teuf/index.html",
    "atlantisPoemIndex": 1,
    "atlantisPoemId": "P01"
  },
  {
    "id": "bang-bang",
    "slug": "bang-bang",
    "title": "Bang Bang",
    "workshop": "Ougrapo",
    "family": "Animation",
    "byline": "Jean Jabely and Raymond Queneau - c. 1958 dossier",
    "year": 1958,
    "status": "passed",
    "rule": "An impossible narrator and a working storyboard. Build a story from the friction between a witness and the machinery it observes.",
    "materialHeader": "How it was made - 6 foraged sources",
    "material": "After Bang Bang (Jean Jabely and Raymond Queneau, c. 1958 dossier); no part of it is reproduced; the slips are original. Foraged: the glider and inventor puppets are cut from a Popular Science Monthly engraving (1894-95, public domain); the helicopter from Penaud's flying models plate (1875, public domain); the magpie from Bowen's lithogr",
    "criticSummary": "Ask what the mechanism did in silence, what the narrator seems to value in audio, and what the combination adds. Locate the first frame where the physical failure can be understood.",
    "segment": [
      9,
      21
    ],
    "duration": "0:30",
    "durationSec": 30,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/bang-bang.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/bang-bang.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/bang-bang/index.html",
    "atlantisPoemIndex": 2,
    "atlantisPoemId": "P02"
  },
  {
    "id": "a-morning-stroll",
    "slug": "a-morning-stroll",
    "title": "A Morning Stroll",
    "workshop": "Ouphopo",
    "family": "Animation",
    "byline": "Grant Orchard - Studio AKA - 2011",
    "year": 2011,
    "status": "near",
    "rule": "One encounter across three eras. Make the same encounter legible as world, medium, and genre change.",
    "materialHeader": "How it was made - 12 foraged sources",
    "material": "Foraged from the Library of Congress: Angelo Rizzuto's 1959 stoop photograph, two Carol M. Highsmith photographs (a Philadelphia row house photographed 2019, standing in for 2009, and a colour rooster), an 1870s stereograph rooster and Esther Bubley's 1943 silhouette. From Wikimedia Commons: Plennert's sliding-door photograph (CC BY-SA 4.",
    "criticSummary": "Screen the triptych in order and ask what repeats, which new condition changes the stakes, and whether the third version earns its escalation. Then compare the diagnostic render to distinguish era from technique.",
    "segment": [
      20.4,
      32.4
    ],
    "duration": "1:08",
    "durationSec": 68,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/a-morning-stroll.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/a-morning-stroll.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/a-morning-stroll/index.html",
    "atlantisPoemIndex": 3,
    "atlantisPoemId": "P03"
  },
  {
    "id": "exercices-de-style",
    "slug": "exercices-de-style",
    "title": "Exercices de style",
    "workshop": "Oulipo",
    "family": "Variations",
    "byline": "Raymond Queneau - 1947",
    "year": 1947,
    "status": "near",
    "rule": "A grammar of retellings. Keep the incident fixed and give each retelling a different rule.",
    "materialHeader": "How it was made - 9 foraged sources",
    "material": "One station incident, six facts, told five ways on one handmade book page. Foraged: Agence Rol's 1920 photograph of a walking man (Wikimedia Commons, public domain), cut out and jointed as the visitor; the shadow puppet is rotoscoped from his matte. Edna C. Rex's painted key (National Gallery of Art, CC0). Via movingimagearchive.com (Prel",
    "criticSummary": "Present the unlabeled variants and have a reader name what stayed stable, what new detail gained force, and which pair feels redundant. Run form-specific checks independently of judgment.",
    "segment": [
      20.9,
      32.9
    ],
    "duration": "1:10",
    "durationSec": 70,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/exercices-de-style.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/exercices-de-style.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/exercices-de-style/index.html",
    "atlantisPoemIndex": 6,
    "atlantisPoemId": "P06"
  },
  {
    "id": "la-cite-raymond-queneau",
    "slug": "la-cite-raymond-queneau",
    "title": "La Cité Raymond Queneau",
    "workshop": "Oumupo",
    "family": "Variations",
    "byline": "Olivier Azam and Laurent Firode - 1998",
    "year": 1998,
    "status": "open",
    "rule": "One picture edit, two soundtracks. Play the same frames twice and let voice and music change their meaning.",
    "materialHeader": "How it was made - 19 foraged sources",
    "material": "One 30-second picture of a paper cité, played twice with two soundtracks. Fiction: model and names invented. Handmade: the cut-paper model (blocks, curved zinc roofs, dormers, hedge, road, lamp), the articulated walker and the window-16 silhouette, cut in code from foraged paper scans (Library of Congress blank sheet; Commons kraft and vintage paper); also room tone, wind, hums, drone, squelches. Foraged from Wikimed",
    "criticSummary": "Review: the rights reviewer passed it; the critic did not, because no fresh viewer has yet watched the two editions to confirm the switch from welcome to watch, and one caption in edition B is a description of the radio rather than the scripted line.",
    "segment": [
      22.5,
      34.5
    ],
    "duration": "1:15",
    "durationSec": 75,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/la-cite-raymond-queneau.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/la-cite-raymond-queneau.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/la-cite-raymond-queneau/index.html",
    "atlantisPoemIndex": 3,
    "atlantisPoemId": "P03"
  },
  {
    "id": "mauro-martino-exercises-in-style",
    "slug": "mauro-martino-exercises-in-style",
    "title": "Exercises in Style - Mauro Martino",
    "workshop": "ALAMO",
    "family": "Variations",
    "byline": "Mauro Martino - exhibited in 2023",
    "year": 2023,
    "status": "near",
    "rule": "Controlled text-to-video variation. Change one direction in the prompt and measure what changes on screen.",
    "materialHeader": "How it was made - 7 foraged sources",
    "material": "Foraged: an Agence Rol 1916 photograph of the new Madeleine-Bastille bus and two Agence Rol 1919 crowd photographs (BnF Gallica via Wikimedia Commons, public domain). The bus, wheels, passengers and waiting crowd are GrabCut cutouts; in the photographic condition (a labelled composite) their real texture refills the same carved outlines.",
    "criticSummary": "Review clips at equal duration and display size. Report the rate at which the intended effect appears in inspected samples and the exact anchors that disappear. Separate observed samples from a claim about the generator in general.",
    "segment": [
      19.2,
      31.2
    ],
    "duration": "1:04",
    "durationSec": 64,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/mauro-martino-exercises-in-style.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/mauro-martino-exercises-in-style.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/mauro-martino-exercises-in-style/index.html",
    "atlantisPoemIndex": 6,
    "atlantisPoemId": "P06"
  },
  {
    "id": "la-belle-hortense",
    "slug": "la-belle-hortense",
    "title": "La Belle Hortense",
    "workshop": "Oulipopo",
    "family": "Literature",
    "byline": "Jacques Roubaud - novel first published in 1985",
    "year": 1985,
    "status": "open",
    "rule": "A mystery arranged by sextine. Permute six recurring motifs and make the mystery readable through their returns.",
    "materialHeader": "How it was made - 18 foraged sources",
    "material": "La belle Hortense, a sextine exercise in hommage to Roubaud's novel; nothing is taken from the novel or its cover. Foraged: FSA/OWI photographs by Jack Delano and Carol M. Highsmith's bench (Library of Congress, public domain), an 1861 envelope (LoC), Daniel Jolivet's Bourré station plates (Commons, CC BY 2.0), a CC0 key, a public-domain",
    "criticSummary": "Have a fresh reader name their leading explanation and which motif changed it before revealing the ending. Evaluate motif recurrence and mystery fairness separately.",
    "segment": [
      19.8,
      31.8
    ],
    "duration": "1:06",
    "durationSec": 66,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/la-belle-hortense.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/la-belle-hortense.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/la-belle-hortense/index.html",
    "atlantisPoemIndex": 13,
    "atlantisPoemId": "P13"
  },
  {
    "id": "le-maki-mococo",
    "slug": "le-maki-mococo",
    "title": "Le Maki Mococo",
    "workshop": "Ouinpo",
    "family": "Variations",
    "byline": "Jean-Christophe Ribot - based around a poem by Jacques Roubaud",
    "year": 2014,
    "status": "near",
    "rule": "Film how readers build meaning. Show a reading change when a word, voice, or image arrives.",
    "materialHeader": "How it was made - 15 foraged sources",
    "material": "A cut-paper mouth reads one fixed poem: as sound, as typed text, then with an image. Foraged from Wikimedia Commons: the voice, 14 single-word Lingua Libre recordings (16 words) by Grendelkhan (CC0) and Vealhurl (\"binturong\", \"popcorn\", CC BY-SA 4.0), trimmed and re-ordered with two declared /z/ splices; the soundtrack is CC BY-SA 4.0. Th",
    "criticSummary": "Ask which clue shifted the reading, whether an alternate remained possible, and whether the cut preserves the order in which clues became available.",
    "segment": [
      19.5,
      31.5
    ],
    "duration": "1:05",
    "durationSec": 65,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/le-maki-mococo.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/le-maki-mococo.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/le-maki-mococo/index.html",
    "atlantisPoemIndex": 8,
    "atlantisPoemId": "P08"
  },
  {
    "id": "cercle-vicieux",
    "slug": "cercle-vicieux",
    "title": "Cercle vicieux",
    "workshop": "Oubapo",
    "family": "Comics",
    "byline": "Étienne Lécroart - 2000",
    "year": 2000,
    "status": "earlier",
    "rule": "Long-form panel palindrome. Reverse a comic's panel sequence after its midpoint.",
    "materialHeader": "How it was made",
    "material": "A four-page palindrome in black-and-white pen and ink; the camera reads panel by panel and holds each full page. Nine panels are drawn once; eight of them appear twice, giving 17 occurrences in the order A B C D E F G H X H G F E D C B A; the script checks each repeat is byte-identical. The hinge X, the bell that can only be rung from beh",
    "criticSummary": "Have someone read at normal pace without the symmetry key, then point to the turning panel and explain which repeated drawing means something different. Check the payoff at phone and print size.",
    "segment": [
      21.8,
      33.8
    ],
    "duration": "1:13",
    "durationSec": 73,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/cercle-vicieux.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/cercle-vicieux.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/cercle-vicieux/index.html",
    "atlantisPoemIndex": 14,
    "atlantisPoemId": "P14"
  },
  {
    "id": "quatre-vingt-quinze",
    "slug": "quatre-vingt-quinze",
    "title": "Quatre-vingt-quinze",
    "workshop": "Ouarchpo",
    "family": "Comics",
    "byline": "Étienne Lécroart - Oubapo",
    "year": 2000,
    "status": "open",
    "rule": "Crossed reading paths. Read the same page across and down to get different stories.",
    "materialHeader": "How it was made - 9 foraged sources",
    "material": "Foraged: the paper is a Library of Congress scan of a blank Federal Theatre Project sheet (public domain). The brass key is Blenheimears' CC0 Commons photograph, cut from a downscaled copy. Cells A and H carry two-level stencils of Jack Delano's 1943 Union Station waiting room (FSA/OWI, public domain). Commons sounds: the Fridingen statio",
    "criticSummary": "Give two readers different starting routes and record their account before showing the other. Ask where they lost direction and what the center panel meant in each reading.",
    "segment": [
      19.2,
      31.2
    ],
    "duration": "1:04",
    "durationSec": 64,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/quatre-vingt-quinze.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/quatre-vingt-quinze.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/quatre-vingt-quinze/index.html",
    "atlantisPoemIndex": 12,
    "atlantisPoemId": "P12"
  },
  {
    "id": "boucle-la",
    "slug": "boucle-la",
    "title": "Boucle-là !",
    "workshop": "Oubapo",
    "family": "Comics",
    "byline": "Étienne Lécroart - Oubapo",
    "year": 2000,
    "status": "passed",
    "rule": "A short palindrome with a hinge. Use one line as the hinge that flips an argument.",
    "materialHeader": "How it was made - 5 foraged sources",
    "material": "LE MOT, after Lécroart's Boucle-là. One page read A B C H C B A. Foraged: the quarrelling couple, cut out of Honoré Daumier's lithograph Mœurs conjugales no. 3 (1839, Rijksmuseum, CC0 via Wikimedia Commons), and two Commons sounds: a hand-bell struck once at the hinge (CC0) and a paper rustle (public domain). Handmade: the cut-out pieces,",
    "criticSummary": "After one natural reading, ask which line shifted the leverage and which repeated line changed meaning. Judge that change before pointing out the symmetry.",
    "segment": [
      19.8,
      31.8
    ],
    "duration": "1:06",
    "durationSec": 66,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/boucle-la.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/boucle-la.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/boucle-la/index.html",
    "atlantisPoemIndex": 1,
    "atlantisPoemId": "P01"
  },
  {
    "id": "moins-dun-quart-de-seconde-pour-vivre",
    "slug": "moins-dun-quart-de-seconde-pour-vivre",
    "title": "Moins d'un quart de seconde pour vivre",
    "workshop": "Oubapo",
    "family": "Comics",
    "byline": "Jean-Christophe Menu and Lewis Trondheim - 1991 edition",
    "year": 1991,
    "status": "passed",
    "rule": "Iconic iteration. Repeat the artwork and make the words carry the action.",
    "materialHeader": "How it was made - 2 foraged sources",
    "material": "Handmade: one brush-ink plate of a long-snouted creature on a park bench at night holding a sealed envelope, built from a recorded 41-stroke ledger and brushed on in the prologue; a five-drawing eye/breath library used only before the plate is frozen; seven balloons and all page lettering written stroke by stroke in a single-stroke pen ha",
    "criticSummary": "Ask what changed in each strip and why the blank beat matters. Compare the two strips at the same size with artwork held constant.",
    "segment": [
      19.8,
      31.8
    ],
    "duration": "1:06",
    "durationSec": 66,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/moins-dun-quart-de-seconde-pour-vivre.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/moins-dun-quart-de-seconde-pour-vivre.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/moins-dun-quart-de-seconde-pour-vivre/index.html",
    "atlantisPoemIndex": 9,
    "atlantisPoemId": "P09"
  },
  {
    "id": "les-caids-de-la-gaudriole",
    "slug": "les-caids-de-la-gaudriole",
    "title": "Les caïds de la gaudriole",
    "workshop": "Oubapo",
    "family": "Comics",
    "byline": "Étienne Lécroart - Oubapo",
    "year": 1974,
    "status": "passed",
    "rule": "Folded dialogue. Let a physical fold bring hidden words and images together.",
    "materialHeader": "How it was made - 11 foraged sources",
    "material": "Foraged: Wilhelm Busch's Max und Moritz plates (1865, public domain, Wikimedia Commons) give the miller, porter and boys, cut out as jointed puppets. Paper is James Puckett's scan (CC BY 2.0, graded); the table is a CC0 wood scan. Paper, thud and switch sounds are public domain from Commons; the bell is Work With Sounds / Konrad Gutkowski",
    "criticSummary": "Have someone fold the marked print or operate the digital equivalent without being told the punchline. Ask what appeared at the seam and whether both readings are coherent.",
    "segment": [
      18.9,
      30.9
    ],
    "duration": "1:03",
    "durationSec": 63,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/les-caids-de-la-gaudriole.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/les-caids-de-la-gaudriole.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/les-caids-de-la-gaudriole/index.html",
    "atlantisPoemIndex": 11,
    "atlantisPoemId": "P11"
  },
  {
    "id": "99-ways-template",
    "slug": "99-ways-template",
    "title": "99 Ways to Tell a Story - Template",
    "workshop": "Oubapo",
    "family": "Comics",
    "byline": "Matt Madden - 2005",
    "year": 2005,
    "status": "open",
    "rule": "Build a neutral baseline. Draw an ordinary event clearly enough to survive many retellings.",
    "materialHeader": "How it was made - 13 foraged sources",
    "material": "A photo-comic page, then performed. Foraged from the Library of Congress: Arthur Rothstein's 1937 FSA photographs of the Randolph, Vermont station agent and a Vermont tavern clock, Esther Bubley's 1943 OWI station front and visitor, a 1922 Red Cross key, and a blank 1934 Federal Theatre Project sheet as paper. Sound: Moving Image Archive",
    "criticSummary": "Ask a reader to retell the incident in order before showing the ledger. Then compare two derivatives and name what each alters while identifying the same incident.",
    "segment": [
      21.8,
      33.8
    ],
    "duration": "1:12",
    "durationSec": 72,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/99-ways-template.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/99-ways-template.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/99-ways-template/index.html",
    "atlantisPoemIndex": 12,
    "atlantisPoemId": "P12"
  },
  {
    "id": "99-ways-subjective",
    "slug": "99-ways-subjective",
    "title": "99 Ways to Tell a Story - Subjective",
    "workshop": "Oubapo",
    "family": "Comics",
    "byline": "Matt Madden - 2005",
    "year": 2005,
    "status": "earlier",
    "rule": "First-person reconstruction. Retell the same incident through what one participant can perceive.",
    "materialHeader": "How it was made",
    "material": "The same office incident (events E1 to E5 from 99-ways-template) redrawn through the clerk's eyes. The film opens on the clerk's own hands on the desk and the note \"Fetch the service key!\" The question \"What time is it?\" comes from a balloon whose tail leaves the frame, with a murmur panned hard left. The wall clock appears only in panel",
    "criticSummary": "Ask what the spectator knew before the turn, which cue changed that knowledge, and whether the endpoint still matches the baseline. Compare without giving the viewer the shot list first.",
    "segment": [
      10.7,
      22.7
    ],
    "duration": "0:36",
    "durationSec": 36,
    "videoUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/99-ways-subjective.mp4",
    "posterUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/assets/films/99-ways-subjective.webp",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/99-ways-subjective/index.html",
    "atlantisPoemIndex": 14,
    "atlantisPoemId": "P14"
  }
];

export const OUXPO_WORKSHOPS = [
  {
    "id": "oulipo",
    "name": "Oulipo",
    "fullName": "Ouvroir de litterature potentielle",
    "group": "Words and code",
    "domain": "Literature",
    "operation": "Combinatorial lines and lipogrammatic exclusion",
    "rule": "Interchangeable line slots stay grammatical across recombinations while one forbidden letter never appears.",
    "architecturalRule": "Modular facade bays recombine across street fronts without repeating a forbidden opening type.",
    "constraintMode": "excerpt",
    "representativeFilmId": "exercices-de-style",
    "crystalColor": "#18b4ff",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oulipo/index.html"
  },
  {
    "id": "oulipopo",
    "name": "Oulipopo",
    "fullName": "Ouvroir de litterature policiere potentielle",
    "group": "Evidence, appetite and civic order",
    "domain": "Detective fiction",
    "operation": "Clue permutation over a single culprit proof",
    "rule": "Physical clues stay fixed; the order they are encountered shifts suspicion without breaking proof of the culprit.",
    "architecturalRule": "Sightlines reveal identical threshold evidence in two traversal sequences with opposite suspect readings.",
    "constraintMode": "cut-b",
    "representativeFilmId": "la-belle-hortense",
    "crystalColor": "#f0c060",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oulipopo/index.html"
  },
  {
    "id": "oucipo",
    "name": "Oucipo",
    "fullName": "Ouvroir de cinematographie potentielle",
    "group": "Time and performance",
    "domain": "Cinema montage",
    "operation": "Fixed shot-pool permutation and Fibonacci frame counts",
    "rule": "Every visible frame resolves to one frozen hashed shot pool while re-slotted edit order changes causal motive.",
    "architecturalRule": "A locked inventory of urban views re-ordered in red pencil transforms an ordinary parcel handoff into an illicit drop.",
    "constraintMode": "cut-b",
    "representativeFilmId": "la-machine-a-tuer-le-temps",
    "crystalColor": "#ff6a5a",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oucipo/index.html"
  },
  {
    "id": "oupeinpo",
    "name": "Oupeinpo",
    "fullName": "Ouvroir de peinture potentielle",
    "group": "Space and sight",
    "domain": "Painting",
    "operation": "Grid tile permutation and forbidden spectral band",
    "rule": "Painted tiles rotate or swap cleanly across shared edges while one banned band of hue never enters the palette.",
    "architecturalRule": "Polychrome masonry courses and shadow planes shift under strict cobalt-ochre Notan separation.",
    "constraintMode": "excerpt",
    "representativeFilmId": "teuf-teuf",
    "crystalColor": "#42d6a4",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oupeinpo/index.html"
  },
  {
    "id": "alamo",
    "name": "ALAMO",
    "fullName": "Atelier de litterature assistee par la mathematique et les ordinateurs",
    "group": "Words and code",
    "domain": "Computational prose",
    "operation": "Grammatical mold populated by donor lexicon",
    "rule": "Syntactic skeleton and inflection slots remain locked while nouns, verbs, and adjectives draw solely from a donor list.",
    "architecturalRule": "Structural masonry grammar remains constant while district material vocabularies substitute cleanly.",
    "constraintMode": "excerpt",
    "representativeFilmId": "mauro-martino-exercises-in-style",
    "crystalColor": "#6ec8ff",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/alamo/index.html"
  },
  {
    "id": "oucuipo",
    "name": "Oucuipo",
    "fullName": "Ouvroir de cuisine potentielle",
    "group": "Evidence, appetite and civic order",
    "domain": "Cuisine",
    "operation": "Palindromic tasting sequence around a hinge course",
    "rule": "Five preparation techniques mirror around a central dish while omitting one ingredient family.",
    "architecturalRule": "Thermal lighting temperatures mirror from cool cyan exterior through warm amber hearth back to cool night stone.",
    "constraintMode": "palindrome",
    "representativeFilmId": "les-caids-de-la-gaudriole",
    "crystalColor": "#ff9c42",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oucuipo/index.html"
  },
  {
    "id": "outrapo",
    "name": "Outrapo",
    "fullName": "Ouvroir de tragi-comedie potentielle",
    "group": "Time and performance",
    "domain": "Stage and theatre",
    "operation": "Time-reversible stage score with explicit action inverses",
    "rule": "Entrances, props, and spoken cues stay playable and dramatically legible when performed from end to start.",
    "architecturalRule": "Courtyard thresholds, doors, and stair flights perform symmetric forward approach and reverse retreat.",
    "constraintMode": "palindrome",
    "representativeFilmId": "renzo-e-luciana",
    "crystalColor": "#ff3d8a",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/outrapo/index.html"
  },
  {
    "id": "oubapo",
    "name": "Oubapo",
    "fullName": "Ouvroir de bande dessinee potentielle",
    "group": "Space and sight",
    "domain": "Comics",
    "operation": "Panel palindrome A-B-C-H-C-B-A and crossed reading paths",
    "rule": "Exact panels mirror around a single unpaired hinge line so adjacency alone reverses who holds leverage.",
    "architecturalRule": "Triptych screening wings mirror flanking frames around a central hinge projection.",
    "constraintMode": "palindrome",
    "representativeFilmId": "boucle-la",
    "crystalColor": "#18b4ff",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oubapo/index.html"
  },
  {
    "id": "ouhispo",
    "name": "Ouhispo",
    "fullName": "Ouvroir d'histoire potentielle",
    "group": "Evidence, appetite and civic order",
    "domain": "History",
    "operation": "Single counterfactual fork in a dated archival record",
    "rule": "Chronology before one intervention stays intact while every downstream record updates consistently.",
    "architecturalRule": "Chalked +4.00m salt flood datums and kintsugi gold seams record exact historical submersion strata.",
    "constraintMode": "excerpt",
    "representativeFilmId": "recits-dellis-island",
    "crystalColor": "#d4b276",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ouhispo/index.html"
  },
  {
    "id": "ouphopo",
    "name": "Ouphopo",
    "fullName": "Ouvroir de photographie potentielle",
    "group": "Space and sight",
    "domain": "Photography",
    "operation": "Clock-sampled route exposure on 8x10 silver plates",
    "rule": "The field camera exposes at strict clock and spatial intervals along a mapped walk rather than aesthetic whim.",
    "architecturalRule": "Brass 8x10 tripods anchor calibrated inverse-tomology sightlines across the courtyard.",
    "constraintMode": "excerpt",
    "representativeFilmId": "a-morning-stroll",
    "crystalColor": "#8fe0ff",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ouphopo/index.html"
  },
  {
    "id": "oumupo",
    "name": "Oumupo",
    "fullName": "Ouvroir de musique potentielle",
    "group": "Time and performance",
    "domain": "Music and sound",
    "operation": "Dual harmonic soundtracks over an identical picture master",
    "rule": "Cadences and stems recombine or swap over locked visual frames so sound alone flips welcome into surveillance.",
    "architecturalRule": "Acoustic room filters and Soundtrack A/B stems re-score the unchanged projected image in real time.",
    "constraintMode": "queneau-audio-b",
    "representativeFilmId": "la-cite-raymond-queneau",
    "crystalColor": "#c084ff",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oumupo/index.html"
  },
  {
    "id": "ouinpo",
    "name": "Ouinpo",
    "fullName": "Ouvroir d'informatique potentielle",
    "group": "Words and code",
    "domain": "Software code",
    "operation": "Dual-test executable source with structural acrostic",
    "rule": "One program passes both a behavioral execution test and a strict formal constraint on its source text.",
    "architecturalRule": "Procedural HDL masonry rules compile simultaneously as walkable 3D geometry and verifiable plan ledgers.",
    "constraintMode": "excerpt",
    "representativeFilmId": "le-maki-mococo",
    "crystalColor": "#5ef2c2",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ouinpo/index.html"
  },
  {
    "id": "outypopo",
    "name": "Outypopo",
    "fullName": "Ouvroir de typographie potentielle",
    "group": "Words and code",
    "domain": "Typography",
    "operation": "Line-break acrostic and rotating optical chiasmus",
    "rule": "Wording stays verbatim while line breaks or rotating discs reveal a second vertical or depth reading.",
    "architecturalRule": "Etched brass plaques and rotating optical discs alternate flat lettering with spatial relief.",
    "constraintMode": "excerpt",
    "representativeFilmId": "anemic-cinema",
    "crystalColor": "#ffe082",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/outypopo/index.html"
  },
  {
    "id": "ouarchpo",
    "name": "Ouarchpo",
    "fullName": "Ouvroir d'architecture potentielle",
    "group": "Space and sight",
    "domain": "Architecture",
    "operation": "12-room 3x4 Knight's Tour itinerary (r1c1 to r3c4)",
    "rule": "Visitor visits all 12 slabs exactly once from 11 to 34 via legal (1,2) or (2,1) chess-knight steps across thresholds.",
    "architecturalRule": "Twelve inlaid limestone-and-cyan courtyard slabs enforce the exact knight's tour and flag illegal steps in crimson.",
    "constraintMode": "excerpt",
    "representativeFilmId": "quatre-vingt-quinze",
    "crystalColor": "#18b4ff",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ouarchpo/index.html"
  },
  {
    "id": "ougrapo",
    "name": "Ougrapo",
    "fullName": "Ouvroir de graphisme potentielle",
    "group": "Space and sight",
    "domain": "Graphic design",
    "operation": "Five geometric primitives in two reading hierarchies",
    "rule": "Five fixed shapes and type blocks rearrange to invert what the viewer reads first and last.",
    "architecturalRule": "Storefront vitrine, cornice, fire escape, screen, and puddle reflections compose primary/secondary Notan hierarchy.",
    "constraintMode": "excerpt",
    "representativeFilmId": "bang-bang",
    "crystalColor": "#ff785a",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ougrapo/index.html"
  },
  {
    "id": "oupolpot",
    "name": "Oupolpot",
    "fullName": "Ouvroir de politique potentielle",
    "group": "Evidence, appetite and civic order",
    "domain": "Civic procedure",
    "operation": "Agenda rotation over invariant voter preferences",
    "rule": "Participants and motions remain identical while rotating agenda order changes which proposal passes.",
    "architecturalRule": "Public ring amphitheaters and courtyard assemblies test collective verdict under rotated screening order.",
    "constraintMode": "cut-b",
    "representativeFilmId": "les-lieux-dune-fugue",
    "crystalColor": "#9ad8ff",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oupolpot/index.html"
  },
  {
    "id": "scion-compiler",
    "name": "SCION Compiler",
    "fullName": "SCION System Instruction Compiler",
    "group": "Compiler and verification",
    "domain": "Autonomous crew direction",
    "operation": "Rule -> Hard Proof -> Verification Fixture -> Blind Critic",
    "rule": "Compiles any creative rule into immutable asset pools, falsifiable acceptance fixtures, and independent blind critique.",
    "architecturalRule": "Binds builder crews and blind critic verdicts so passed, near, and open works remain inspectable in public.",
    "constraintMode": "queneau-audio-b",
    "representativeFilmId": "la-machine-a-tuer-le-temps",
    "crystalColor": "#ffffff",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/system-instruction-compiler/index.html"
  }
];

export const OULIPO_PROMPTS = [
  {
    "id": 1,
    "slug": "la-machine-a-tuer-le-temps",
    "work": "La Machine à tuer le temps",
    "title": "Fixed shot pool",
    "family": "Cinema",
    "byline": "Oucipo and Raymond Queneau - c. 1974",
    "line": "Make different films from one locked inventory of shots.",
    "hasFilm": true,
    "invariant": "Freeze one asset manifest before branching. Every visible frame must resolve to a declared asset and valid source range. Permit timing, order, repeat, omission, reverse, and independent audio changes. Keep geometry, color, content, and framing of every referenced image fixed for this exercise.",
    "proof": "Shoot or draw eight short originals: a clock, a hand with a parcel, a second hand, a door, a glance, a dropped receipt, a person exiting, and an empty threshold. Make a 20-30 second ordinary handoff and a second cut that makes the parcel seem illicit. Screen once with one shared sound bed, then with both final mixes. The historical count is 42. Eight is this proof's budget.",
    "critic": "Ask for the perceived cause, the person acting on it, and the exact cut or audible cue that changed the inference. Report whether each cut reads at normal speed and whether the distinction survives the common-sound screening.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/la-machine-a-tuer-le-temps/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/la-machine-a-tuer-le-temps.md"
  },
  {
    "id": 2,
    "slug": "un-homme-qui-dort",
    "work": "Un homme qui dort",
    "title": "Second-person voice",
    "family": "Cinema",
    "byline": "Georges Perec and Bernard Queysanne - 1974 release",
    "line": "Let a voice say \"you\" while the image observes someone else.",
    "hasFilm": true,
    "invariant": "Keep narrative address in the second person in the constrained language. Quoted diegetic speech lives on its own track. Preserve the declared addressee until a marked shift. Keep a voice-free passage long enough for the spectator to notice the body or place on its own.",
    "proof": "Build 35 seconds: a person wakes, ignores a ringing telephone, and takes an identical staircase twice. Keep the camera outside their viewpoint. Record two original second-person tracks with identical words, one ahead of actions and one delayed. Leave a held shot with only room sound.",
    "critic": "Have a fresh viewer watch once at normal speed and mark when the voice feels addressed to them. Ask what the body does while the voice is silent and where narration merely duplicates visible behavior.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/un-homme-qui-dort/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/un-homme-qui-dort.md"
  },
  {
    "id": 3,
    "slug": "les-lieux-dune-fugue",
    "work": "Les Lieux d'une fugue",
    "title": "Route and remembered time",
    "family": "Cinema",
    "byline": "Georges Perec - 1978",
    "line": "Let present-day places carry a remembered route.",
    "hasFilm": true,
    "invariant": "Protect the site identity of each shot and the status of each recollection. An inferred place link remains visibly uncertain in the record. Default to present-day spaces and a dislocated voice track. Use enacted images only under a declared alternate method.",
    "proof": "Make a 45-60 second portrait of a fictional childhood departure. Film or stage three places: a doorway, a junction, a bench. Shoot one place twice from the same position at different times. Place the memory of the bench over the doorway, then return to the bench in silence.",
    "critic": "Ask which location returned, where the voice seems to belong, and whether the viewer can distinguish a recollection from a claim about the visible present. Let exact chronology remain uncertain when the project declares it uncertain.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/les-lieux-dune-fugue/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/les-lieux-dune-fugue.md"
  },
  {
    "id": 4,
    "slug": "recits-dellis-island",
    "work": "Récits d'Ellis Island",
    "title": "Traces and testimony",
    "family": "Cinema",
    "byline": "Robert Bober and Georges Perec - 1980",
    "line": "Give a place, its records, and its witnesses distinct voices.",
    "hasFilm": true,
    "invariant": "A specific quotation retains its speaker, timecode, context, and permitted use. Staged or fictional testimony carries a visible label. A photograph can support a claim about what it shows and must have separately verified identity or date for additional claims. Keep disputed evidence available in the ledger.",
    "proof": "Make two 25-second movements around a fictional or consented closed rail station: an empty platform plus a dated trace, then two accounts of the last train that disagree about a detail. Use original or cleared materials. Carry both accounts into the cut and make the disagreement intelligible.",
    "critic": "Ask the reviewer to point to what they saw, what each person said, and what remains unresolved. Inspect captions and context before accepting a cut that combines different speakers or decades.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/recits-dellis-island/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/recits-dellis-island.md"
  },
  {
    "id": 5,
    "slug": "le-chant-du-styrene",
    "work": "Le Chant du styrène",
    "title": "Reverse manufacture in verse",
    "family": "Cinema",
    "byline": "Alain Resnais and Raymond Queneau - 1958",
    "line": "Trace a finished object back to its material with a metered voice.",
    "hasFilm": true,
    "invariant": "Follow declared process edges in reverse dependency order. Separate industrial process order from whether a shot runs forward or backward. In French use classical alexandrine scansion and mark the 6+6 break. For another language declare the chosen metrical analogue and its spoken verification method.",
    "proof": "Make a 25-40 second reverse tour from a cast key or a user-supplied object. Stage four steps from finished form toward mold, intermediate material, and raw stock as verified for the chosen fabrication. Write four original lines in the chosen meter. Place one cut on a caesura and one against it to test the effect.",
    "critic": "Have someone reconstruct the material sequence without a diagram, then locate where voice and image meet or pull apart. Listen to actual performed meter. A valid syllable count alone leaves delivery open.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/le-chant-du-styrene/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/le-chant-du-styrene.md"
  },
  {
    "id": 6,
    "slug": "zazie-dans-le-metro",
    "work": "Zazie dans le métro",
    "title": "Visual slapstick from verbal play",
    "family": "Cinema",
    "byline": "Louis Malle, adapting Raymond Queneau - 1960",
    "line": "Carry a verbal joke into a cut, a gesture, or the street itself.",
    "hasFilm": true,
    "invariant": "Preserve the protagonist's objective and a recognizable anchor at every discontinuous cut. Each effect introduces a specific reversal with a consequence. Keep a clean continuity cut as the reference for comparing comic timing.",
    "proof": "Make a 20-second pursuit of a bus, train, or other promised vehicle. Use three city locations and one prop that gets reinterpreted twice. Test a jump cut for impossible distance and a match cut that turns a queue into an obstacle. Start with the same straightforward chase.",
    "critic": "With sound off, have a viewer state the goal and locate the moment each joke turns. Replay with sound and see whether impact, pause, or offscreen cue improves the timing.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/zazie-dans-le-metro/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/zazie-dans-le-metro.md"
  },
  {
    "id": 7,
    "slug": "renzo-e-luciana",
    "work": "Renzo e Luciana",
    "title": "Rules that choreograph a couple",
    "family": "Cinema",
    "byline": "Mario Monicelli and co-writers including Italo Calvino - 1962",
    "line": "Stage an ordinary relationship inside schedules, rules, and cramped space.",
    "hasFilm": true,
    "invariant": "Preserve the declared rule and each actor's knowledge while they improvise. Track the clock, who sees whom, and the consequence of disclosure in each beat. Any deliberate rule violation changes exposure state and is carried forward.",
    "proof": "Make a 35-second two-person encounter around a factory or service desk where co-workers must conceal a private commitment. They have one overlapping break and one doorway visible to a supervisor. Play the encounter under the original shift and a late bell that removes the safe window.",
    "critic": "Ask what each person wanted, what prevented them, and which small action kept the relationship intact. Compare a sound-off read with the bell restored.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/renzo-e-luciana/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/renzo-e-luciana.md"
  },
  {
    "id": 8,
    "slug": "monsieur-ripois",
    "work": "Monsieur Ripois",
    "title": "Interested confession",
    "family": "Cinema",
    "byline": "René Clément - dialogue by Raymond Queneau - 1954",
    "line": "Cut between what a speaker claims, what happened, and what a listener hears.",
    "hasFilm": true,
    "invariant": "Preserve an event ledger independent of each telling. Mark recollected images as a perspective unless an independent scene or material trace supports them. Each pivotal line has a listener consequence that can be staged and inspected.",
    "proof": "Make a 30-45 second encounter in which a visitor claims they returned a borrowed object. Cut to a version of the return that hides one consequential gesture. Give the listener a receipt, a look, or an audible clue that can change what they decide to do next.",
    "critic": "Ask what the speaker wants now, what the listener believes, and which cut, look, or clause changed the balance. Run two viewers on alternate reaction placements if possible.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/monsieur-ripois/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/monsieur-ripois.md"
  },
  {
    "id": 9,
    "slug": "la-mort-en-ce-jardin",
    "work": "La Mort en ce jardin",
    "title": "Material resistance and surreal interruption",
    "family": "Cinema",
    "byline": "Luis Buñuel and co-writers including Raymond Queneau - 1956",
    "line": "Put a group under pressure and let one strange object redirect its choices.",
    "hasFilm": true,
    "invariant": "Conserve resources and track location and possession across cuts. Declare the scope of any impossible behavior. Tie the strange detail to an action the group can take and a state that persists after it.",
    "proof": "Stage 30-45 seconds of three people crossing a flooded passage with one dry bag and one safe plank. An immaculate wedding shoe floats into reach. One person retrieves it and the group has to change its crossing order. Make an alternate in which the interruption stays visually identical but lands earlier.",
    "critic": "Ask where the physical danger lies, what the object changes, and when a character makes the consequential choice. Review dry staging and final mix as separate conditions.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/la-mort-en-ce-jardin/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/la-mort-en-ce-jardin.md"
  },
  {
    "id": 10,
    "slug": "anemic-cinema",
    "work": "Anémic cinéma",
    "title": "Rotating type and apparent depth",
    "family": "Cinema",
    "byline": "Marcel Duchamp, with Man Ray and Marc Allégret - 1926",
    "line": "Alternate optical depth with words that demand to be read.",
    "hasFilm": true,
    "invariant": "Keep the geometry on a flat plane for the proof. Preserve glyph order under rotation and keep the two disc kinds legible. Make the release motion safe to inspect, with predictable playback and a still or reduced-motion view when the result is interactive.",
    "proof": "Make 18-25 seconds with two original optical discs and two original text discs. One seems to expand toward the eye and one recedes. Then make one reading disc legible at its chosen speed. Offer a still pass to distinguish legibility of layout from the effect of movement.",
    "critic": "Record which disc appears to pulse in depth, where a viewer loses their reading position, and whether the switch changes how they look. Judge the effect at intended size and speed.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/anemic-cinema/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/anemic-cinema.md"
  },
  {
    "id": 11,
    "slug": "cercle-vicieux",
    "work": "Cercle vicieux",
    "title": "Long-form panel palindrome",
    "family": "Comics",
    "byline": "Étienne Lécroart - 2000",
    "line": "Reverse a comic's panel sequence after its midpoint.",
    "hasFilm": true,
    "invariant": "Every mirrored occurrence points to the exact original panel and lettering. Declare whether the work uses a single hinge panel or a seam between paired panels. Page grids may change with format while the flattened panel order remains identical.",
    "proof": "Make a four-page original story with nine unique panels and one of those as the hinge. Use the other eight panels on either side, yielding 17 occurrences. Begin with an action that reads as accusation and returns as protection. Place the hinge on a purposeful page turn.",
    "critic": "Have someone read at normal pace without the symmetry key, then point to the turning panel and explain which repeated drawing means something different. Check the payoff at phone and print size.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/cercle-vicieux/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/cercle-vicieux.md"
  },
  {
    "id": 12,
    "slug": "quatre-vingt-quinze",
    "work": "Quatre-vingt-quinze",
    "title": "Crossed reading paths",
    "family": "Comics",
    "byline": "Étienne Lécroart - Oubapo",
    "line": "Read the same page across and down to get different stories.",
    "hasFilm": true,
    "invariant": "Use one immutable panel and text for each coordinate in all traversals. Each declared route visits legal cells in its published order. Each route has its own supported setup and resolution. Offer axis cues that remain clear in grayscale or at small size.",
    "proof": "Build a 3x3 original grid. Read it row-major as a lost-key story and column-major as a story about who set up the encounter. Make the center panel answer different preceding beats. Require both endings to use the same final cell.",
    "critic": "Give two readers different starting routes and record their account before showing the other. Ask where they lost direction and what the center panel meant in each reading.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/quatre-vingt-quinze/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/quatre-vingt-quinze.md"
  },
  {
    "id": 13,
    "slug": "boucle-la",
    "work": "Boucle-là !",
    "title": "A short palindrome with a hinge",
    "family": "Comics",
    "byline": "Étienne Lécroart - Oubapo",
    "line": "Use one line as the hinge that flips an argument.",
    "hasFilm": true,
    "invariant": "Mirror the complete sequence of story panels around the hinge, preserving art and words. Title and page furniture live outside the mirrored sequence. Record how the pragmatic meaning changes through adjacency alone.",
    "proof": "Draw one page of seven occurrences: three panels, one hinge, the same three in reverse. Two people dispute who left a note. Make the hinge reveal that the note was meant for the person accusing the other. Repeat the art and lettering exactly.",
    "critic": "After one natural reading, ask which line shifted the leverage and which repeated line changed meaning. Judge that change before pointing out the symmetry.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/boucle-la/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/boucle-la.md"
  },
  {
    "id": 14,
    "slug": "moins-dun-quart-de-seconde-pour-vivre",
    "work": "Moins d'un quart de seconde pour vivre",
    "title": "Iconic iteration",
    "family": "Comics",
    "byline": "Jean-Christophe Menu and Lewis Trondheim - 1991 edition",
    "line": "Repeat the artwork and make the words carry the action.",
    "hasFilm": true,
    "invariant": "For the strict proof every image occurrence uses the same art bytes, crop, scale, and frame. Keep balloons on a separate plane. The artwork-only raster must compare equal across the strip.",
    "proof": "Draw a figure seated on a bench holding an unopened envelope. Repeat the drawing four times. In one strip the figure persuades themself to wait. In the other, the same pose becomes an alibi. Leave one panel wordless in at least one cut.",
    "critic": "Ask what changed in each strip and why the blank beat matters. Compare the two strips at the same size with artwork held constant.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/moins-dun-quart-de-seconde-pour-vivre/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/moins-dun-quart-de-seconde-pour-vivre.md"
  },
  {
    "id": 15,
    "slug": "les-caids-de-la-gaudriole",
    "work": "Les caïds de la gaudriole",
    "title": "Folded dialogue",
    "family": "Comics",
    "byline": "Étienne Lécroart - Oubapo",
    "line": "Let a physical fold bring hidden words and images together.",
    "hasFilm": true,
    "invariant": "Use only ink present on the sheet. Model occlusion and movement by the declared fold geometry. Define print scale and a seam tolerance before composing. A hidden or revealed phrase must be recoverable from explicit visible fragments.",
    "proof": "Make a printable strip with two visible panels and one marked fold. The open panels set up a misunderstanding over a borrowed key. Folding joins two existing text fragments and aligns the hands to reveal who held it. Include an animated or toggled digital fold preview if physical printing is unavailable.",
    "critic": "Have someone fold the marked print or operate the digital equivalent without being told the punchline. Ask what appeared at the seam and whether both readings are coherent.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/les-caids-de-la-gaudriole/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/les-caids-de-la-gaudriole.md"
  },
  {
    "id": 16,
    "slug": "99-ways-template",
    "work": "99 Ways to Tell a Story - Template",
    "title": "Build a neutral baseline",
    "family": "Comics",
    "byline": "Matt Madden - 2005",
    "line": "Draw an ordinary event clearly enough to survive many retellings.",
    "hasFilm": true,
    "invariant": "Freeze the source event graph once a fresh reader can reconstruct it. Panel timing and framing may vary between adaptations. Distinguish source facts, visible cues, and interpretations so one does not silently change another.",
    "proof": "Draw one page in six to eight panels. A person leaves a desk, hears a question from another room, answers, reaches the cupboard, and forgets why. Build one compressed retelling and one new point of view after the baseline passes independent reading.",
    "critic": "Ask a reader to retell the incident in order before showing the ledger. Then compare two derivatives and name what each alters while identifying the same incident.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/99-ways-template/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/99-ways-template.md"
  },
  {
    "id": 17,
    "slug": "99-ways-subjective",
    "work": "99 Ways to Tell a Story - Subjective",
    "title": "First-person reconstruction",
    "family": "Comics",
    "byline": "Matt Madden - 2005",
    "line": "Retell the same incident through what one participant can perceive.",
    "hasFilm": true,
    "invariant": "Hold canonical participants, causality, and outcome fixed. Every visible object must be accessible from the chosen viewpoint. Handle outside-view events with a permitted sensory cue, inference, or uncertainty. Mark reflective glimpses as geometrically supported.",
    "proof": "Redraw a six-panel household anecdote through the main character's eyes. Preserve its initial errand and failed outcome. Provide one unseen interruption through sound or a speech balloon and one visible object that only enters after a head turn.",
    "critic": "Ask what the spectator knew before the turn, which cue changed that knowledge, and whether the endpoint still matches the baseline. Compare without giving the viewer the shot list first.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/99-ways-subjective/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/99-ways-subjective.md"
  },
  {
    "id": 18,
    "slug": "teuf-teuf",
    "work": "Teuf-Teuf",
    "title": "Animated history of a mechanism",
    "family": "Animation",
    "byline": "Jean Jabely - commentary by Raymond Queneau - 1956",
    "line": "Show what each invention makes possible through motion and consequence.",
    "hasFilm": true,
    "invariant": "Keep historical attribution tied to a source and mark staged compression. Preserve the same challenge across comparisons. Carry contact, force, and material limits through motion. Time a commentary joke to a visible causal beat.",
    "proof": "Make 30 seconds of a load moved by dragging, rolling on loose cylinders, and riding on a simple wheeled platform. Present it as a demonstration of mechanisms and cite chronology only where sourced. Give one nonhuman object a brief commentary line. Make the improvement readable with sound off.",
    "critic": "Ask which problem each mechanism solved and where commentary added a distinct idea. Compare the same staging with and without the commentary.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/teuf-teuf/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/teuf-teuf.md"
  },
  {
    "id": 19,
    "slug": "bang-bang",
    "work": "Bang Bang",
    "title": "An impossible narrator and a working storyboard",
    "family": "Animation",
    "byline": "Jean Jabely and Raymond Queneau - c. 1958 dossier",
    "line": "Build a story from the friction between a witness and the machinery it observes.",
    "hasFilm": true,
    "invariant": "Keep factual mechanism claims tied to evidence or make the scene visibly fictional. Maintain a stable narrator viewpoint. A crucial image and cue each contribute a distinct inference, and the animatic shows the attempt and consequence.",
    "proof": "Create a 25-35 second animatic about a bird watching a fictional inventor try a paper wing, a rubber-band rotor, and a failed glide. Show one particular failure as a short board sequence. Use the bird's calm narration to reframe the event as a reasonable action from its own perspective.",
    "critic": "Ask what the mechanism did in silence, what the narrator seems to value in audio, and what the combination adds. Locate the first frame where the physical failure can be understood.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/bang-bang/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/bang-bang.md"
  },
  {
    "id": 20,
    "slug": "a-morning-stroll",
    "work": "A Morning Stroll",
    "title": "One encounter across three eras",
    "family": "Animation",
    "byline": "Grant Orchard - Studio AKA - 2011",
    "line": "Make the same encounter legible as world, medium, and genre change.",
    "hasFilm": true,
    "invariant": "Declare protected beats and their observable signatures before producing the eras. Each era renders them legibly. Let world-specific consequences differ only where the direction allows. Track time period, genre, and render technique as separate variables.",
    "proof": "Create three 12-18 second versions of someone watching an animal enter an unlikely place. Choose three eras and distinct visual systems. Match one action and one sound cue precisely enough to be recognized. Let the third version exploit a new environmental affordance.",
    "critic": "Screen the triptych in order and ask what repeats, which new condition changes the stakes, and whether the third version earns its escalation. Then compare the diagnostic render to distinguish era from technique.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/a-morning-stroll/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/a-morning-stroll.md"
  },
  {
    "id": 21,
    "slug": "exercices-de-style",
    "work": "Exercices de style",
    "title": "A grammar of retellings",
    "family": "Variations",
    "byline": "Raymond Queneau - 1947",
    "line": "Keep the incident fixed and give each retelling a different rule.",
    "hasFilm": true,
    "invariant": "Retain declared incident facts or make permitted omissions traceable. Preserve a baseline for comparison. Each variant has one primary operation and a declared relationship to the source. Variants with equivalent effects count as one approach when selecting work.",
    "proof": "Write one original six-beat mundane incident and four short retellings: a log in reverse order, a witness's sensory inventory, a notice with rigid format, and a version narrated by an object. Give every variant a demonstrably different transformation. Start with four and scale toward 99 only when new operators earn their place.",
    "critic": "Present the unlabeled variants and have a reader name what stayed stable, what new detail gained force, and which pair feels redundant. Run form-specific checks independently of judgment.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/exercices-de-style/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/exercices-de-style.md"
  },
  {
    "id": 22,
    "slug": "la-cite-raymond-queneau",
    "work": "La Cité Raymond Queneau",
    "title": "One picture edit, two soundtracks",
    "family": "Variations",
    "byline": "Olivier Azam and Laurent Firode - 1998",
    "line": "Play the same frames twice and let voice and music change their meaning.",
    "hasFilm": true,
    "invariant": "Lock frame count, order, dimensions, and cadence. Render both editions from the same video essence where practical. If re-encoding, verify decoded frames under the same representation. Preserve a silent playback as the control.",
    "proof": "Edit 25-35 seconds of a quiet housing complex, railway platform, or meeting hall. Score it once as a welcoming community space and once as a place of uneasy surveillance. Keep a common loudness target and test a voice-only or music-only crossover at the key cut.",
    "critic": "Ask the viewer to locate which heard cue changed their reading of the same shot. Counterbalance screening order if there are multiple viewers. Hold picture and compare playback at the same level.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/la-cite-raymond-queneau/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/la-cite-raymond-queneau.md"
  },
  {
    "id": 23,
    "slug": "mauro-martino-exercises-in-style",
    "work": "Exercises in Style - Mauro Martino",
    "title": "Controlled text-to-video variation",
    "family": "Variations",
    "byline": "Mauro Martino - exhibited in 2023",
    "line": "Change one direction in the prompt and measure what changes on screen.",
    "hasFilm": true,
    "invariant": "Preserve protected event anchors for accepted comparisons. Record what the engine actually lets you pin. Keep intervention, model, conditioning, and stochastic run differences distinct. If output is still-only, evaluate it as still imagery and deliver it under that milestone.",
    "proof": "Make a baseline of a small bus encounter. Test two interventions, one concerning camera stance and one concerning visual treatment. Use matched seeds where possible, or at least two samples per condition if reproducibility is limited. Keep duration and protected action stable. Use an executable procedural animatic if the requested generator is unavailable.",
    "critic": "Review clips at equal duration and display size. Report the rate at which the intended effect appears in inspected samples and the exact anchors that disappear. Separate observed samples from a claim about the generator in general.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/mauro-martino-exercises-in-style/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/mauro-martino-exercises-in-style.md"
  },
  {
    "id": 24,
    "slug": "la-belle-hortense",
    "work": "La Belle Hortense",
    "title": "A mystery arranged by sextine",
    "family": "Literature",
    "byline": "Jacques Roubaud - novel first published in 1985",
    "line": "Permute six recurring motifs and make the mystery readable through their returns.",
    "hasFilm": true,
    "invariant": "For this new exercise apply the six-position sextine permutation [6,1,5,2,4,3] to the previous order. Use all six motifs once per module. Protect clue dependencies and keep the solution deducible before reveal. The formula is this prompt's operational choice, alongside the documented sextine lineage.",
    "proof": "Write six short scenes or pages around a misplaced key and six motifs: key, bell, coat, bench, receipt, and locked door. Apply the permutation in all six modules. Make one motif act first as background and later as evidence. Give a reader enough to solve the immediate mystery without reciting the formula.",
    "critic": "Have a fresh reader name their leading explanation and which motif changed it before revealing the ending. Evaluate motif recurrence and mystery fairness separately.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/la-belle-hortense/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/la-belle-hortense.md"
  },
  {
    "id": 25,
    "slug": "le-maki-mococo",
    "work": "Le Maki Mococo",
    "title": "Film how readers build meaning",
    "family": "Variations",
    "byline": "Jean-Christophe Ribot - based around a poem by Jacques Roubaud",
    "line": "Show a reading change when a word, voice, or image arrives.",
    "hasFilm": true,
    "invariant": "Keep text and cue release order explicit. Retain actual responses in context. Use consenting participants with the appropriate rights, or clearly fictional voice and animation. Preserve uncertainty and plausible alternate readings.",
    "proof": "Make a one-minute study of a short original poem with an unfamiliar animal or object name. Give readers sound first, then text, then an image. Record or stage two plausible guesses and one reconsideration. Use adults with consent or clearly fictional performers when appropriate for the resources.",
    "critic": "Ask which clue shifted the reading, whether an alternate remained possible, and whether the cut preserves the order in which clues became available.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/le-maki-mococo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/le-maki-mococo.md"
  },
  {
    "id": 26,
    "slug": "system-instruction-compiler",
    "work": "Any prompt or system",
    "title": "SCION System Instruction Compiler",
    "family": "Compiler",
    "byline": "Agent-First Architect x SCION Autonomous Animation Studio",
    "line": "Turn a brief, prompt, workflow, or tool into a system instruction that can direct real production.",
    "hasFilm": false,
    "invariant": "",
    "proof": "",
    "critic": "",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/system-instruction-compiler/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/system-instruction-compiler.md"
  },
  {
    "id": 27,
    "slug": "oulipo",
    "work": "Oulipo",
    "title": "Combinatorial lines and a lipogram",
    "family": "Workshops",
    "byline": "Ouvroir de littérature potentielle - Literature",
    "line": "Write interchangeable lines, then measure what survives a forbidden letter.",
    "hasFilm": false,
    "invariant": "Keep event order and outcomes fixed. Write six slots with three distinct lines per slot. Any line must fit its slot beside every other slot's choices. Freeze the line bank before applying the secondary lipogram.",
    "proof": "Make a six-line incident with three alternatives per line and show two sharply different assemblies. Apply a declared letter ban to the frozen bank and show two surviving texts. Report 3⁶ = 729 possible ID combinations before filtering and the actual survivor count afterward.",
    "critic": "Read the samples without their IDs. Check that each delivers the same six facts and has a recognizable voice. Verify the character rule on the assembled text and inspect the slot with the fewest alternatives.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oulipo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/oulipo.md"
  },
  {
    "id": 28,
    "slug": "oulipopo",
    "work": "Oulipopo",
    "title": "One solution, two clue orders",
    "family": "Workshops",
    "byline": "Ouvroir de littérature policière potentielle - Detective fiction",
    "line": "Permute the evidence in a locked-room mystery and count the explanations still possible.",
    "hasFilm": false,
    "invariant": "Freeze the room rules, culprit, method, evidence wording, and final clue. Every scheduled clue is true of the solution. Two readings use the same evidence and differ in the order of the earlier clues.",
    "proof": "Write two short versions of a sealed-room or sealed-container puzzle. Show the reader where they can pause and solve it before opening the answer. Publish the surviving-set trace after each clue in each version.",
    "critic": "Check that the two openings create different plausible suspicions, the final answer follows from shown facts, and a second valid answer or unstated access route would fail the proof.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oulipopo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/oulipopo.md"
  },
  {
    "id": 29,
    "slug": "oucipo",
    "work": "Oucipo",
    "title": "Fibonacci montage",
    "family": "Workshops",
    "byline": "Ouvroir de cinématographie potentielle - Cinema",
    "line": "Cut the same six shots twice under an exact frame-count score.",
    "hasFilm": false,
    "invariant": "Use one frozen inventory of six shots, each exactly once per edit. Positions take 8, 13, 21, 34, 55, and 89 frames at 24 fps. Use straight cuts and a fixed in-point with 89 usable frames per shot. Keep the same ambience bed and any short sync cues attached to their source shots.",
    "proof": "Make a chronological cut and a second version that opens on a consequence. Export both in constant frame rate with edit lists showing source ranges and cumulative output frames. Each shot needs an action cue legible even in its shortest assigned window.",
    "critic": "Screen both cuts before looking at the edit lists. Mark where you first infer why the key sits on the bench. Check that every action ID remains legible and the final service-door state survives the trim.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oucipo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/oucipo.md"
  },
  {
    "id": 30,
    "slug": "oupeinpo",
    "work": "Oupeinpo",
    "title": "Tile permutation and a forbidden hue",
    "family": "Workshops",
    "byline": "Ouvroir de peinture potentielle - Painting",
    "line": "Change the composition by moving the same painted tiles across a grid.",
    "hasFilm": false,
    "invariant": "Freeze sixteen equal tiles and their orientations. Declare one excluded hue group and the admissible swatches before painting. Every assembly displays each tile exactly once and keeps its pigments, marks, and orientation fixed.",
    "proof": "Arrange six marked tiles into one connected figure in assembly A. In assembly B disperse the same six so every connected component has at most two tiles. Show both canvases side by side and keep a photograph or source layer for every tile.",
    "critic": "Inspect the frozen swatches and both tile manifests. Identify whether a viewer can trace the continuous motif in A and where the figure dissolves in B.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oupeinpo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/oupeinpo.md"
  },
  {
    "id": 31,
    "slug": "alamo",
    "work": "ALAMO",
    "title": "Grammatical mold, donor lexicon",
    "family": "Workshops",
    "byline": "Atelier de littérature assistée par la mathématique et les ordinateurs - Paul Braffort and Jacques Roubaud",
    "line": "Build a runnable generator that puts one text's vocabulary into another text's grammar.",
    "hasFilm": false,
    "invariant": "Freeze the source mold, donor spans, slot types, and declared agreement rules. Preserve fixed words and punctuation. Every inserted lemma must come from the donor and every surface form must have a documented inflection. Report an unfillable slot explicitly.",
    "proof": "From an original source of two to four lines, remove content words at four or more typed positions. Build a tiny runnable generator and a closed, attributable donor lexicon. Return two distinct legal outputs, their fill traces, and a run that reproduces one output from its seed.",
    "critic": "Reconstruct each output from the mold and the trace. Check agreement, position, donor provenance, and any meter actually declared. Read both outputs and identify which change the new vocabulary makes audible.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/alamo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/alamo.md"
  },
  {
    "id": 32,
    "slug": "oucuipo",
    "work": "Oucuipo",
    "title": "A palindromic tasting menu",
    "family": "Workshops",
    "byline": "Ouvroir de cuisine potentielle - Cuisine",
    "line": "Mirror five cooking techniques around one course and leave an ingredient family out.",
    "hasFilm": false,
    "invariant": "Use five courses with technique sequence roast, steam, poach, steam, roast. Choose an excluded ingredient family up front. Apply it to all nested ingredients. Keep position pairs distinct as dishes while sharing the declared technique.",
    "proof": "Make a five-course menu with recipe cards, defining steps, an ingredient substitution ledger, and a common prep timeline. Make the center course change the direction of the sequence from opening to closing.",
    "critic": "Check execution order, technique symmetry, and the full ingredient tree. Describe what the design predicts and record sensory judgments only for food actually tasted.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oucuipo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/oucuipo.md"
  },
  {
    "id": 33,
    "slug": "outrapo",
    "work": "Outrapo",
    "title": "A reversible stage score",
    "family": "Workshops",
    "byline": "Ouvroir de tragi-comédie potentielle - Theatre",
    "line": "Perform one cue score forward and back with an explicit inverse for each action.",
    "hasFilm": false,
    "invariant": "Freeze six cue cards, their words, and each inverse before rehearsal. Forward order is 1 through 6. Reverse order is 6 through 1 and starts in the actual forward ending state. Track reversibility in the recorded prop, position, and cue states.",
    "proof": "Run the six-card score forward and immediately in reverse. Publish the script and before/after state at every cue. Use an envelope with a resettable closure and a reversible light or bell indicator if those props change.",
    "critic": "Trace props and marks without a reset between passages. Ask a spectator to describe each passage's objective and report the earliest cue that loses dramatic or physical continuity.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/outrapo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/outrapo.md"
  },
  {
    "id": 34,
    "slug": "oubapo",
    "work": "Oubapo",
    "title": "One image, two orders of captions",
    "family": "Workshops",
    "byline": "Ouvroir de bande dessinée potentielle - Comics",
    "line": "Repeat one drawing nine times and let two traversal orders change what its captions mean.",
    "hasFilm": false,
    "invariant": "Use one drawing at the same crop and scale in every cell. Freeze one caption per cell. Readers traverse the same 3x3 page across rows or down columns. Both routes share their first and last cell. Route labels live outside the panels.",
    "proof": "Make one nine-panel page and two annotated route transcripts. Give one reading a straightforward report and the other a plausible account of intent. Use the central caption as the hinge and let the shared end close both accounts.",
    "critic": "Verify plate identity and caption stability across routes. Ask readers to point to the earlier captions that license their different readings of cell 22.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oubapo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/oubapo.md"
  },
  {
    "id": 35,
    "slug": "ouhispo",
    "work": "Ouhispo",
    "title": "Change one event in the record",
    "family": "Workshops",
    "byline": "Ouvroir d'histoire potentielle - History",
    "line": "Fork a dated record at one intervention and trace the consequences.",
    "hasFilm": false,
    "invariant": "Keep the source ledger intact and behaviors before the fork fixed. Edit exactly one baseline premise at the fork. Keep independent background facts fixed in both timelines. Mark each downstream claim as attested, hypothetical, or unresolved.",
    "proof": "Make two parallel timelines with five to seven entries each. Show a shared prefix, one mapped change, and at least two downstream steps. Give each divergence a causal predecessor and state what would weaken the inference.",
    "critic": "Point to the single intervention and reconstruct the proposed chain. Flag silent edits to the baseline and hypothetical inferences presented as sourced evidence.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ouhispo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/ouhispo.md"
  },
  {
    "id": 36,
    "slug": "ouphopo",
    "work": "Ouphopo",
    "title": "A route sampled by the clock",
    "family": "Workshops",
    "byline": "Ouvroir de photographie potentielle - Photography",
    "line": "Make a contact sheet whose exposures follow a fixed interval and route.",
    "hasFilm": false,
    "invariant": "Declare the route, framing policy, six capture times, and tolerance before departure. Take at most one exposure per scheduled time and keep it in its slot. Keep misses visible and record permitted exposure adjustments.",
    "proof": "Walk one declared segment and build a six-slot contact sheet. Label actual capture time and offset for each frame or a reason for a miss. Include a small route map with the scheduled positions or the actual positions when known.",
    "critic": "Audit the sequence against capture times and route. Ask what the imposed timing revealed or skipped. Point to each miss and any plausible correction that would alter the rule.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ouphopo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/ouphopo.md"
  },
  {
    "id": 37,
    "slug": "oumupo",
    "work": "Oumupo",
    "title": "Music that survives a shuffle",
    "family": "Workshops",
    "byline": "Ouvroir de musique potentielle - Music",
    "line": "Compose four modules and verify every possible join in a shuffled piece.",
    "hasFilm": false,
    "invariant": "Freeze four original four-bar modules in one meter, tempo, and boundary harmony. All directed joins between distinct modules must pass the same pulse, harmonic, and audible seam checks. Use identical module renders in both assemblies.",
    "proof": "Render two audibly distinct orders and a review reel of the twelve directed joins. Include the closing join for each piece if it is presented as a loop. Explain how the same shared motif functions differently in each order.",
    "critic": "Listen for dropped beats, harmonic ruptures, cut tails, and indistinct arcs. Verify the full join matrix and mark any seam that needs a new mix or composition.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oumupo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/oumupo.md"
  },
  {
    "id": 38,
    "slug": "ouinpo",
    "work": "Ou'inpo",
    "title": "Runnable code with an acrostic",
    "family": "Workshops",
    "byline": "Ouvroir d'informatique potentielle - Informatics",
    "line": "Make one program pass a behavior test and a separate test of its source form.",
    "hasFilm": false,
    "invariant": "Freeze the input and output contract before writing. Write six top-level Python function declarations in source order. Their initials must spell a six-letter word. Every function must run on the normal entry path and perform a declared part of the behavior.",
    "proof": "Deliver one Python program and checks that run it, exercise all six functions, and extract the initials from top-level function declarations with the standard AST parser. Record independent pass or fail results for output and form.",
    "critic": "Run the program from its declared invocation. Check both negative cases and trace every function to a necessary result. Read the source as an acrostic and as maintainable code.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ouinpo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/ouinpo.md"
  },
  {
    "id": 39,
    "slug": "outypopo",
    "work": "Outypopo",
    "title": "An acrostic made with line breaks",
    "family": "Workshops",
    "byline": "Potential typography - Typographic and visual poetry",
    "line": "Keep a text verbatim and use line breaks to reveal a second reading.",
    "hasFilm": false,
    "invariant": "Use exactly the same characters after normalizing whitespace, in the same order, for both specimens. Lock font family, size, and line height. Allow line breaks, alignment, spacing, and weight.",
    "proof": "Deliver a run-in specimen and a lineated specimen in which three or more line initials form a readable word. Make the second message enrich the original text. Include a print specimen or a responsive preview that preserves line beginnings in its supported widths.",
    "critic": "Read at the intended distance and identify the primary text and the acrostic. Flag any forced line wrap, clipping, changed text, or secondary reading that requires a legend to notice.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/outypopo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/outypopo.md"
  },
  {
    "id": 40,
    "slug": "ouarchpo",
    "work": "Ouarchpo",
    "title": "Rooms on a knight's tour",
    "family": "Workshops",
    "byline": "Ouvroir d'architecture potentielle - Architecture",
    "line": "Distinguish an admissible sequence of rooms from a route that can actually be walked.",
    "hasFilm": false,
    "invariant": "Visit each room exactly once from entrance to exit. Every consecutive pair makes a legal knight move on room centers. Draw continuous routes that cross only the intended room thresholds in order. Declare any levels and corridor junctions.",
    "proof": "Produce a twelve-room diagram and a schematic plan. Annotate the walk through all thresholds and mark path crossings and optional choices. Report graph feasibility and drawn walking continuity separately.",
    "critic": "Trace the drawn route without jumping across walls or accidentally entering a future room. Check where the visual or physical experience supports the chosen program sequence.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ouarchpo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/ouarchpo.md"
  },
  {
    "id": 41,
    "slug": "ougrapo",
    "work": "Ougrapo",
    "title": "Five primitives, two poster hierarchies",
    "family": "Workshops",
    "byline": "Potential graphic design - Graphisme",
    "line": "Move the same copy and geometric vocabulary into two different reading orders.",
    "hasFilm": false,
    "invariant": "Lock the copy, background, palette, font family, weights, and page grid. Use circle, rectangle, triangle, line, and arc as the entire drawn vocabulary apart from fixed text. Each composition must use all five and keep text legible.",
    "proof": "Make two posters from identical words. Give each a different intended first-read block. Ship editable source and rendered previews, with a legend listing every primitive and its placements.",
    "critic": "Before viewing the placements, record the first block you noticed and the action you inferred. Check the shape inventory and inspect legibility at a small viewing scale.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/ougrapo/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/ougrapo.md"
  },
  {
    "id": 42,
    "slug": "oupolpot",
    "work": "Oupolpot",
    "title": "Rotate the agenda",
    "family": "Workshops",
    "byline": "Ouvroir de politique potentielle - Politics",
    "line": "Hold preferences fixed and see which proposals pass when the agenda starts elsewhere.",
    "hasFilm": false,
    "invariant": "Hold proposals, participants, ballots, eligibility, admission time, and decision threshold fixed. Each proposal consumes one equal slot. Compare a fixed queue and a cyclic agenda with only the starting position changed.",
    "proof": "Simulate four proposals, four voters, and three slots per session. Print both agendas, the order heard, votes cast, resulting decisions, and deferred proposals. Run all four start positions and count who reaches the agenda.",
    "critic": "Recalculate the outcomes from the disclosed rule. Distinguish ballot support, access to a vote, and adoption. Identify which dependencies would change if participants changed their strategy.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/oupolpot/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/oupolpot.md"
  },
  {
    "id": 43,
    "slug": "exercices-de-style-animated",
    "work": "Exercices de style - Animated",
    "title": "One animatic, three ways to see a beat",
    "family": "Workshops",
    "byline": "After Raymond Queneau - Animation",
    "line": "Retell six fixed beats by changing movement timing or what the frame lets the viewer see.",
    "hasFilm": false,
    "invariant": "Lock the rigs or artwork, protected key poses, props, event order, sound bed, and 288-frame runtime at 24 fps. The timing variant changes holds and transitions while keeping the baseline frame. The framing variant keeps the baseline exposure sheet and uses one altered viewing rectangle.",
    "proof": "Render a baseline and two twelve-second animatics. In the timing variant lengthen anticipation before the envelope opens and pay back the frames elsewhere. In the framing variant limit peripheral visibility and give each protected action a cue within the smaller field.",
    "critic": "Watch each clip once before consulting the cue map. Identify all six actions and the strongest perceived shift in expectation. Check that the crop preserves visible evidence and that the timing branch drew its evidence from the same poses.",
    "promptUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/s/exercices-de-style-animated/index.html",
    "markdownUrl": "https://hartswf0.github.io/bolas/paeleo/scion/oulipo/prompts/exercices-de-style-animated.md"
  }
];

export const OULIPO_TALLY = Object.freeze({
  totalFilms: OULIPO_FILMS.length,
  passed: OULIPO_FILMS.filter((f) => f.status === "passed").length,
  near: OULIPO_FILMS.filter((f) => f.status === "near").length,
  open: OULIPO_FILMS.filter((f) => f.status === "open").length,
  earlier: OULIPO_FILMS.filter((f) => f.status === "earlier").length,
  workshops: OUXPO_WORKSHOPS.length,
  prompts: OULIPO_PROMPTS.length
});

export function getOulipoFilm(idOrIndex) {
  if (typeof idOrIndex === "number" && Number.isFinite(idOrIndex)) {
    const n = OULIPO_FILMS.length;
    const idx = ((Math.trunc(idOrIndex) % n) + n) % n;
    return OULIPO_FILMS[idx];
  }
  const needle = String(idOrIndex || "").trim().toLowerCase();
  return (
    OULIPO_FILMS.find((f) => f.id === needle || f.slug === needle) ||
    OULIPO_FILMS.find((f) => f.title.toLowerCase() === needle) ||
    OULIPO_FILMS[0]
  );
}

export function getFilmsForAtlantisPoem(poemIndexOrId) {
  let idx = 1;
  if (typeof poemIndexOrId === "number") {
    idx = Math.max(1, Math.min(14, Math.trunc(poemIndexOrId)));
  } else {
    const m = String(poemIndexOrId || "").match(/(\d+)/);
    if (m) idx = Math.max(1, Math.min(14, Number(m[1])));
  }
  return OULIPO_FILMS.filter((f) => f.atlantisPoemIndex === idx);
}
