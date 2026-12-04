// Wildhaven's own data: the island's zones, the powers creatures teach,
// the things you can place, and the habitat recipes that attract creatures.

export const N = 44;            // the island grid is N × N tiles
export const LEVEL = 0.5;       // height of one land level, in world units
export const MAX_H = 5;

// Surfaces. Faded ones are what the Hush left behind; Bloom restores them.
export const S = { SEA: 0, GRASS: 1, FGRASS: 2, SAND: 3, FSAND: 4, ROCK: 5, FROCK: 6, PATH: 7, WATER: 8 };
export const FADED = new Set([S.FGRASS, S.FSAND, S.FROCK]);
export const RESTORE = { [S.FGRASS]: S.GRASS, [S.FSAND]: S.SAND, [S.FROCK]: S.ROCK };

export const ZONES = [
  { id: "meadow", name: "Sunny Meadow", icon: "🌼", grass: "#8CD35F", grass2: "#7BC452", hint: "Where your camp is. Bloom the grey grass back to green!" },
  { id: "lagoon", name: "Lagoon Shore", icon: "🐚", grass: "#A9DC68", grass2: "#97CF5B", hint: "Sandy beaches and pools. Splash makes water." },
  { id: "woods", name: "Whisperwood", icon: "🌲", grass: "#4FAE62", grass2: "#45A058", hint: "A deep green forest. Sprout grows trees." },
  { id: "peaks", name: "Number Peaks", icon: "⛰️", grass: "#9FCB9A", grass2: "#8FBE8B", hint: "High rocky hills where maths creatures live." },
  { id: "heart", name: "Heart Grove", icon: "💛", grass: "#B8E07A", grass2: "#A6D46C", hint: "The middle of the island. Something sleeps here…" },
];
// a zone opens when this much of the zone before it is restored
export const UNLOCK_AT = 0.4;

// Powers. Each creature type teaches one. Costs are in Word Sparks.
export const POWERS = {
  bloom:  { name: "Bloom",     icon: "🌸", type: "spelling",    cost: 1, colour: "#FF7EB6", does: "Turns grey ground green (a 3×3 patch). On green grass it grows flowers." },
  splash: { name: "Splash",    icon: "💧", type: "homophones",  cost: 2, colour: "#3FA7F5", does: "Makes a pool of water." },
  sprout: { name: "Sprout",    icon: "🌳", type: "wordclass",   cost: 2, colour: "#3E9B3C", does: "Grows a tree on green grass." },
  stone:  { name: "Stonework", icon: "🪨", type: "punctuation", cost: 1, colour: "#C2384C", does: "Lays a path. On a path it sets a boulder; on water it builds a bridge." },
  shape:  { name: "Shape",     icon: "⛰️", type: "grammar",     cost: 1, colour: "#7E4BBD", does: "Raises or lowers the land by one step." },
  glow:   { name: "Glow",      icon: "🏮", type: "vocab",       cost: 2, colour: "#F5B700", does: "Places a lantern that shines at night." },
  build:  { name: "Build",     icon: "🏠", type: "affixes",     cost: 8, colour: "#3F6FD8", does: "Builds a cosy hut. Add furniture nearby and invite a creature from your Word Book." },
  count:  { name: "Count",     icon: "💎", type: "maths",       cost: 3, colour: "#19B3A6", does: "Grows a number crystal." },
};
export const POWER_ORDER = ["bloom", "splash", "sprout", "stone", "shape", "glow", "build", "count"];
export const POWER_FOR_TYPE = { spelling: "bloom", homophones: "splash", wordclass: "sprout", punctuation: "stone", grammar: "shape", vocab: "glow", affixes: "build",
  mfacts: "count", mplace: "count", mfrac: "count", mmeasure: "count", mshape: "count", mpattern: "count" };

// Things that stand on a tile. solid: you can’t walk through it.
export const ITEMS = {
  flowers:   { name: "Flowers",    icon: "🌼", solid: false },
  tree:      { name: "Tree",       icon: "🌳", solid: true },
  boulder:   { name: "Boulder",    icon: "🪨", solid: true },
  bridge:    { name: "Bridge",     icon: "🌉", solid: false },
  lantern:   { name: "Lantern",    icon: "🏮", solid: true },
  crystal:   { name: "Crystal",    icon: "💎", solid: true },
  hut:       { name: "Cosy Hut",   icon: "🏠", solid: true },
  // the Workshop (Craft)
  bench:     { name: "Bench",      icon: "🪑", solid: true,  cost: 3, craft: true, furniture: true },
  fence:     { name: "Fence",      icon: "🚧", solid: true,  cost: 1, craft: true },
  sign:      { name: "Signpost",   icon: "🪧", solid: true,  cost: 2, craft: true },
  rug:       { name: "Rug",        icon: "🟥", solid: false, cost: 2, craft: true, furniture: true },
  potplant:  { name: "Pot Plant",  icon: "🪴", solid: true,  cost: 1, craft: true, furniture: true },
  picnic:    { name: "Picnic Rug", icon: "🧺", solid: false, cost: 3, craft: true, furniture: true },
  bookshelf: { name: "Bookshelf",  icon: "📚", solid: true,  cost: 4, craft: true, furniture: true },
  birdbath:  { name: "Bird Bath",  icon: "⛲", solid: true,  cost: 3, craft: true },
  swing:     { name: "Swing",      icon: "🎠", solid: true,  cost: 4, craft: true, furniture: true },
  mailbox:   { name: "Letterbox",  icon: "📮", solid: true,  cost: 2, craft: true },
  well:      { name: "Wishing Well", icon: "🪣", solid: true, cost: 5, craft: true },
  drum:      { name: "Story Drum", icon: "🥁", solid: true,  cost: 3, craft: true, furniture: true },
};
// Workshop items open in this order: the first five at the start, one more for each new resident
export const CRAFT_ORDER = ["bench", "fence", "sign", "rug", "potplant", "picnic", "bookshelf", "birdbath", "mailbox", "swing", "drum", "well"];
export const CRAFT_START = 5;

// Habitats: what has to be within 2 tiles of a spot (a 5 × 5 square) for creatures to visit.
// need: item counts, plus water / path / rock / sand tile counts and minimum height.
export const HABITATS = [
  { id: "flowerbed",  name: "Flower Bed",      icon: "🌼", need: { flowers: 4 },                          types: ["spelling", "vocab"],            hint: "Lots of flowers growing together." },
  { id: "pond",       name: "Little Pond",     icon: "🪷", need: { water: 4, flowers: 1 },                types: ["homophones"],                   hint: "A pool of water with a flower beside it." },
  { id: "grove",      name: "Tree Grove",      icon: "🌳", need: { tree: 3 },                             types: ["wordclass"],                    hint: "A few trees close together." },
  { id: "stonegarden",name: "Stone Garden",    icon: "🪨", need: { path: 5, boulder: 1 },                 types: ["punctuation"],                  hint: "Paths with a big rock." },
  { id: "lanternwalk",name: "Lantern Walk",    icon: "🏮", need: { lantern: 2, path: 3 },                 types: ["vocab", "grammar"],             hint: "A path lit by lanterns." },
  { id: "hilltop",    name: "Breezy Hilltop",  icon: "⛰️", need: { height: 4, flowers: 2 },               types: ["grammar", "wordclass"],         hint: "Flowers on high ground (Shape the land up)." },
  { id: "nook",       name: "Reading Nook",    icon: "📚", need: { bookshelf: 1, bench: 1, rug: 1 },      types: ["affixes", "grammar"],           hint: "Somewhere to sit and read." },
  { id: "lagoon",     name: "Lily Lagoon",     icon: "🌉", need: { water: 8, bridge: 1 },                 types: ["homophones", "punctuation"],    hint: "Lots of water with a bridge across." },
  { id: "beach",      name: "Sunny Beach",     icon: "🏖️", need: { sand: 6, picnic: 1 },                  types: ["vocab", "spelling"],            hint: "A picnic on the sand." },
  { id: "picnic",     name: "Muddle Picnic",   icon: "🧺", need: { picnic: 1, tree: 2, flowers: 2 },      types: ["muddle"],                       hint: "A picnic under trees, with flowers. Muddled creatures love it." },
  { id: "crystals",   name: "Crystal Cave",    icon: "💎", need: { crystal: 3, rock: 4 },                 types: ["maths"],                        hint: "Crystals among rocks, up in the Peaks." },
  { id: "numgarden",  name: "Number Garden",   icon: "🔢", need: { crystal: 1, sign: 1, path: 3, flowers: 2 }, types: ["maths"],                   hint: "A garden path with a sign and a crystal." },
  { id: "heart",      name: "Heart Tree",      icon: "💛", need: { tree: 4, lantern: 2 }, zone: "heart",   types: ["legend"],                       hint: "Trees and lanterns in the Heart Grove, once the whole island is waking up." },
];
export const HAB_BY_ID = Object.fromEntries(HABITATS.map(h => [h.id, h]));
export const HAB_CAPACITY = 2;

// right answers needed and tries allowed, by rarity (the same as the main game)
export const HEARTS = { 1: [2, 3], 2: [2, 3], 3: [3, 4], 4: [3, 4], 5: [4, 6] };

export const SPARKS_PER_RIGHT = 3;
export const START_SPARKS = 8;

export const PROFILE_COLOURS = { blue: "#3E5BD8", red: "#E63946", green: "#3FA34F", purple: "#8E5BD8", pink: "#FF7FAF", orange: "#F2862E" };

// What residents sometimes ask for: an item near their home.
export const REQUESTS = [
  { item: "flowers", text: "Could you grow some flowers near me?" },
  { item: "lantern", text: "It gets dark at night. A lantern near me would be lovely!" },
  { item: "tree", text: "I’d love a shady tree near my home." },
  { item: "bench", text: "Could I have a bench to sit on?" },
  { item: "birdbath", text: "A bird bath near me would be so fun to splash in!" },
  { item: "potplant", text: "A pot plant would make my home feel cosy." },
  { item: "sign", text: "Can you put up a sign so visitors find me?" },
];
