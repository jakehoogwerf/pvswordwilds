// Wildhaven's own data: the biomes, the powers creatures teach, the things you can
// place, the habitat recipes that attract creatures, and the guardians of each chapter.
// Every gameplay number lives here, so it can be tuned without touching the rules.

export const SCALE = 2.25;      // how much bigger than the first island (72 tiles across) every distance is: 1.3 × √3, three times v3's land
export const N = 162;           // the island grid is N × N tiles (72 × SCALE)
export const CACHE_SPARKS = 5;  // sparks in a hidden spark cache
export const LEVEL = 0.5;       // height of one land level, in world units
export const MAX_H = 7;
export const SKY_Y = 7.5;       // how high the Skyreach Isles float

// Surfaces. Each tile also has a fade flag: 1 while the Hush still holds it.
export const S = { SEA: 0, GRASS: 1, SAND: 2, ROCK: 3, PATH: 4, WATER: 5, SNOW: 6, ICE: 7, LAVA: 8, BASALT: 9, MUD: 10, CLOUD: 11, DUNE: 12 };
export const SURF_NAME = ["sea", "grass", "sand", "rock", "path", "water", "snow", "ice", "lava", "basalt", "mud", "cloud", "dune"];
// ground you can put things on, and ground that plants grow in
export const GROUND = new Set([S.GRASS, S.SAND, S.ROCK, S.PATH, S.SNOW, S.BASALT, S.MUD, S.CLOUD, S.DUNE]);
export const SOIL = new Set([S.GRASS, S.SAND, S.SNOW, S.BASALT, S.MUD, S.CLOUD, S.DUNE]);

// The biomes, in story order. Zones 0–6 make a ring round the island, 7 floats above it, 8 is the middle.
export const ZONES = [
  { id: "meadow", name: "Sunny Meadow",     icon: "🌼", grass: "#8CD35F", grass2: "#7BC452", water: "#4CC3F0", ambient: null,      hint: "Where your camp is. Bloom the grey grass back to green!" },
  { id: "beach",  name: "Driftwood Beach",  icon: "🐚", grass: "#A9DC68", grass2: "#97CF5B", water: "#2FD0E0", ambient: "spray",   hint: "Golden sand and tide pools. Little islands sit just off the shore." },
  { id: "woods",  name: "Whisperwood",      icon: "🌲", grass: "#3F9A55", grass2: "#36894B", water: "#3AA6C9", ambient: "spores",  hint: "A deep, misty forest full of thorns and glowing mushrooms." },
  { id: "swamp",  name: "Murkmire",         icon: "🐸", grass: "#6E8F43", grass2: "#62803B", water: "#4E7F5A", ambient: "fog",     hint: "A foggy swamp. Lily pads, willows and things that glow in the dark." },
  { id: "peaks",  name: "Frostfall Peaks",  icon: "🏔️", grass: "#9CC9A5", grass2: "#8DBB97", water: "#9FD8F2", ambient: "snow",    hint: "Snowy mountains where maths creatures live. Mind the high ledges!" },
  { id: "crater", name: "Ember Crater",     icon: "🌋", grass: "#7E8C4E", grass2: "#6F7C44", water: "#59B5D6", ambient: "embers",  hint: "A sleepy volcano. The lava glows again when the colour comes back." },
  { id: "dunes",  name: "Mirage Dunes",     icon: "🏜️", grass: "#B9C76A", grass2: "#A9B85E", water: "#33C1D9", ambient: "sand",    hint: "Rolling dunes, cactus and half-buried ruins." },
  { id: "sky",    name: "Skyreach Isles",   icon: "☁️", grass: "#B9E8A0", grass2: "#A8DD8E", water: "#8FD9FF", ambient: "sparkle", hint: "Islands floating in the sky. Ride the wind stair to get up here." },
  { id: "heart",  name: "Heart Grove",      icon: "💛", grass: "#B8E07A", grass2: "#A6D46C", water: "#6FD3F5", ambient: "petals",  hint: "The middle of the island, where the Great Lexicon sleeps." },
];
export const Z = Object.fromEntries(ZONES.map((z, k) => [z.id, k]));
// sparks cost more in later biomes, so later chapters take more answers
export const COST_MULT = [1, 1, 1, 2, 2, 2, 2, 3, 3];

// Powers. Each creature type teaches one. Costs are in Word Sparks (before COST_MULT).
export const POWERS = {
  bloom:  { name: "Bloom",     icon: "🌸", type: "spelling",    cost: 1, colour: "#FF7EB6", does: "Wakes grey ground (a 3×3 patch) and clears brambles. On woken ground it grows flowers." },
  splash: { name: "Splash",    icon: "💧", type: "homophones",  cost: 2, colour: "#3FA7F5", does: "Makes a pool of water (ice in the snow). On lava it cools it to rock." },
  sprout: { name: "Sprout",    icon: "🌳", type: "wordclass",   cost: 2, colour: "#3E9B3C", does: "Grows a tree that suits the biome: palms, pines, willows, cactus…" },
  stone:  { name: "Stonework", icon: "🪨", type: "punctuation", cost: 1, colour: "#C2384C", does: "Lays a path. On a path it sets a boulder; on water it builds a bridge." },
  shape:  { name: "Shape",     icon: "⛰️", type: "grammar",     cost: 1, colour: "#7E4BBD", does: "Raises or lowers the land by one step." },
  glow:   { name: "Glow",      icon: "🏮", type: "vocab",       cost: 2, colour: "#F5B700", does: "Places a lantern that shines at night." },
  build:  { name: "Build",     icon: "🏠", type: "affixes",     cost: 6, colour: "#3F6FD8", does: "Builds a cosy hut. Add furniture nearby and invite a creature from your Word Book." },
  count:  { name: "Count",     icon: "💎", type: "maths",       cost: 3, colour: "#19B3A6", does: "Grows a number crystal." },
};
export const POWER_ORDER = ["bloom", "splash", "sprout", "stone", "shape", "glow", "build", "count"];
export const POWER_FOR_TYPE = { spelling: "bloom", homophones: "splash", wordclass: "sprout", punctuation: "stone", grammar: "shape", vocab: "glow", affixes: "build",
  mfacts: "count", mplace: "count", mfrac: "count", mmeasure: "count", mshape: "count", mpattern: "count" };
export const MATH_TYPES = ["mfacts", "mplace", "mfrac", "mmeasure", "mshape", "mpattern"];

// Legendary powers: each guardian gives one when it wakes. Each one is the key to the next biome's Lost Pages.
export const LEGEND_POWERS = {
  shelfbridge: { name: "Shelf Bridge",    icon: "📚", cost: 3, colour: "#C77B3B", from: "catalogue", does: "Builds a book bridge across a whole stretch of water at once." },
  inktide:     { name: "Ink Tide",        icon: "🐙", cost: 3, colour: "#4B3FA0", from: "inktopus",  does: "A wave of ink washes away thorns and wakes the ground (3×3)." },
  dawnsong:    { name: "Dawn Song",       icon: "🎶", cost: 4, colour: "#FF8C42", from: "symphonix", does: "A song of morning that lifts fog and wakes the ground (5×5)." },
  starstep:    { name: "Starstep",        icon: "🌙", cost: 2, colour: "#8C7BFF", from: "lunacorn",  does: "Raises ground into a glowing step, one below the highest tile beside it." },
  tribridge:   { name: "Triangle Bridge", icon: "📐", cost: 3, colour: "#2A9D8F", from: "pythagoryx",does: "Builds a stone bridge across lava or water, up to 5 tiles." },
  digengine:   { name: "Dig Engine",      icon: "⚙️", cost: 3, colour: "#8D6E63", from: "gearagon",  does: "Digs away sand mounds (3×3) and sometimes finds a spark gem." },
  sunburst:    { name: "Sunburst",        icon: "☀️", cost: 6, colour: "#FFB300", from: "solarion",  does: "Wakes a huge area (7×7), clears storm clouds and starts the wind stair." },
  wordfall:    { name: "Wordfall",        icon: "📖", cost: 5, colour: "#B0263A", from: "thesaurex", does: "Words rain down: wakes a 5×5 area and grows flowers, trees and crystals." },
  rainbow:     { name: "Rainbow Road",    icon: "🌈", cost: 1, colour: "#E040FB", from: "everwyrm",  does: "Lays a shining rainbow path. Just for fun!" },
};
export const ALL_POWERS = { ...POWERS, ...LEGEND_POWERS };

// The guardians: one per chapter. zone = the biome they guard. trial = [questions, right answers needed].
// cat = the topic their trial asks about (falls back to any topic if the teacher has switched it off).
export const GUARDIANS = [
  { id: "catalogue",  zone: 0, power: "shelfbridge", title: "The Sleeping Librarian", trial: [8, 5],  colour: "#C77B3B", aura: "#FFD48A", cat: "spelling" },
  { id: "inktopus",   zone: 1, power: "inktide",     title: "The Ink of the Deep",    trial: [9, 6],  colour: "#4B3FA0", aura: "#9C8CFF", cat: "punctuation" },
  { id: "symphonix",  zone: 2, power: "dawnsong",    title: "The Song in the Trees",  trial: [9, 6],  colour: "#FF6B3D", aura: "#FFB36B", cat: "homophones" },
  { id: "lunacorn",   zone: 3, power: "starstep",    title: "The Moon on the Water",  trial: [10, 7], colour: "#8C7BFF", aura: "#D7CCFF", cat: "affixes" },
  { id: "pythagoryx", zone: 4, power: "tribridge",   title: "The Peak of Numbers",    trial: [10, 7], colour: "#2A9D8F", aura: "#A6F3E8", maths: true },
  { id: "gearagon",   zone: 5, power: "digengine",   title: "The Inventor in the Fire", trial: [10, 7], colour: "#E4572E", aura: "#FFB347", cat: "grammar" },
  { id: "solarion",   zone: 6, power: "sunburst",    title: "The Lion of Noon",       trial: [11, 8], colour: "#FFB300", aura: "#FFE680", cat: "wordclass" },
  { id: "thesaurex",  zone: 7, power: "wordfall",    title: "The Keeper of Every Word", trial: [11, 8], colour: "#B0263A", aura: "#FFC93C", cat: "vocab" },
  { id: "everwyrm",   zone: 8, power: "rainbow",     title: "The Colour of Everything", trial: [12, 9], colour: "#E040FB", aura: "#FFFFFF", final: true },
];
export const GUARDIAN_BY_ID = Object.fromEntries(GUARDIANS.map(g => [g.id, g]));
export const TRIAL_RETRY_COST = 10;   // sparks to try a trial again, so a retry means more practice first

// What each chapter asks before its guardian stirs.
export const CHAPTER_GOALS = {
  restore: [0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.15, 0.2],   // part of the biome woken (lower as SCALE grew: about the same number of Blooms as v2's 60%)
  habitats: [2, 2, 2, 2, 2, 2, 2, 2, 0],                     // habitats made in the biome
  residents: [2, 2, 2, 3, 3, 3, 3, 3, 0],                    // creatures living in the biome
  pages: 3,                                                  // Lost Pages found (not in the Heart Grove)
};

// Things that stand on a tile. solid: you can’t walk through it.
export const ITEMS = {
  flowers:   { name: "Flowers",    icon: "🌼", solid: false },
  tree:      { name: "Tree",       icon: "🌳", solid: true },
  boulder:   { name: "Boulder",    icon: "🪨", solid: true },
  bridge:    { name: "Bridge",     icon: "🌉", solid: false },
  lantern:   { name: "Lantern",    icon: "🏮", solid: true },
  crystal:   { name: "Crystal",    icon: "💎", solid: true },
  hut:       { name: "Cosy Hut",   icon: "🏠", solid: true },
  rainbow:   { name: "Rainbow Road", icon: "🌈", solid: false },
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
  windmill:  { name: "Windmill",   icon: "🌬️", solid: true,  cost: 6, craft: true },
  snowman:   { name: "Snow Pal",   icon: "⛄", solid: true,  cost: 2, craft: true, furniture: true },
  // rare: only the travelling merchant sells the plans for these
  starlamp:  { name: "Star Lamp",   icon: "🌟", solid: true,  cost: 4, craft: true, rare: true },
  flowerarch:{ name: "Flower Arch", icon: "💐", solid: false, cost: 5, craft: true, rare: true },
  lettertotem:{ name: "Letter Totem", icon: "🔠", solid: true, cost: 5, craft: true, rare: true },
};
export const RARE_ITEMS = ["starlamp", "flowerarch", "lettertotem"];
export const RARE_PRICE = 20;
// Workshop items open in this order: the first five at the start, one more for each new resident
export const CRAFT_ORDER = ["bench", "fence", "sign", "rug", "potplant", "picnic", "bookshelf", "birdbath", "mailbox", "swing", "snowman", "drum", "well", "windmill"];
export const CRAFT_START = 5;

// Things the map starts with, that powers clear or wake.
export const OBSTACLES = {
  bramble:    { name: "Grey brambles",  solid: true, clears: ["bloom", "sunburst", "wordfall"], hint: "Bloom wakes up brambles." },
  thorns:     { name: "Ink-black thorns", solid: true, clears: ["inktide"], hint: "These thorns are too tough for Bloom. Inktopus’s Ink Tide could wash them away." },
  fogbank:    { name: "Thick fog",      solid: true, clears: ["dawnsong", "sunburst"], hint: "Nobody can see through this fog. A song of morning might lift it." },
  dunepile:   { name: "Sand mound",     solid: true, clears: ["digengine"], hint: "Something is buried under this sand. You need a way to dig." },
  stormcloud: { name: "Storm cloud",    solid: true, clears: ["sunburst", "wordfall"], hint: "A grumbly storm cloud. Only bright sunshine will clear it." },
};

// Habitats: what has to be within 2 tiles of a spot (a 5 × 5 square) for creatures to visit.
// need: item counts, plus surface counts (water, path, sand…) and minimum height. zone: only in that biome.
export const HABITATS = [
  // anywhere
  { id: "flowerbed",  name: "Flower Bed",      icon: "🌼", need: { flowers: 4 },                           types: ["spelling", "vocab"],         hint: "Lots of flowers growing together." },
  { id: "grove",      name: "Tree Grove",      icon: "🌳", need: { tree: 3 },                              types: ["wordclass"],                 hint: "A few trees close together." },
  { id: "stonegarden",name: "Stone Garden",    icon: "🪨", need: { path: 5, boulder: 1 },                  types: ["punctuation"],               hint: "Paths with a big rock." },
  { id: "lanternwalk",name: "Lantern Walk",    icon: "🏮", need: { lantern: 2, path: 3 },                  types: ["vocab", "grammar"],          hint: "A path lit by lanterns." },
  { id: "nook",       name: "Reading Nook",    icon: "📚", need: { bookshelf: 1, bench: 1, rug: 1 },       types: ["affixes", "grammar"],        hint: "Somewhere to sit and read." },
  { id: "picnic",     name: "Muddle Picnic",   icon: "🧺", need: { picnic: 1, tree: 2, flowers: 2 },       types: ["muddle"],                    hint: "A picnic under trees, with flowers. Muddled creatures love it." },
  { id: "numgarden",  name: "Number Garden",   icon: "🔢", need: { crystal: 1, sign: 1, path: 3, flowers: 2 }, types: ["maths"],                  hint: "A garden path with a sign and a crystal." },
  // Sunny Meadow
  { id: "hilltop",    name: "Breezy Hilltop",  icon: "⛰️", need: { height: 3, flowers: 2 }, zone: "meadow",  types: ["grammar", "wordclass"],      hint: "Flowers on high ground in the meadow (Shape the land up)." },
  { id: "pond",       name: "Little Pond",     icon: "🪷", need: { water: 4, flowers: 1 }, zone: "meadow",    types: ["homophones"],                hint: "A meadow pool with a flower beside it." },
  // Driftwood Beach
  { id: "tidepool",   name: "Tide Pool",       icon: "🦀", need: { water: 3, sand: 4 }, zone: "beach",        types: ["homophones", "punctuation"], hint: "Little pools of water among the sand." },
  { id: "sunnybeach", name: "Sunny Beach",     icon: "🏖️", need: { sand: 6, picnic: 1 }, zone: "beach",       types: ["vocab", "spelling"],         hint: "A picnic on the sand." },
  { id: "palmcove",   name: "Palm Cove",       icon: "🌴", need: { tree: 2, sand: 5 }, zone: "beach",         types: ["wordclass", "muddle"],       hint: "Palm trees on a sandy beach." },
  // Whisperwood
  { id: "fairyring",  name: "Mushroom Ring",   icon: "🍄", need: { flowers: 5, tree: 1 }, zone: "woods",      types: ["muddle", "vocab"],           hint: "Lots of Whisperwood mushrooms round a tree." },
  { id: "owlhollow",  name: "Owl Hollow",      icon: "🦉", need: { tree: 4, lantern: 1 }, zone: "woods",      types: ["grammar", "wordclass"],      hint: "Deep trees with a light among them." },
  // Murkmire
  { id: "lilypond",   name: "Lily Pond",       icon: "🐸", need: { water: 5, flowers: 2 }, zone: "swamp",     types: ["homophones", "spelling"],    hint: "Swamp water with lilies." },
  { id: "bogwalk",    name: "Boardwalk",       icon: "🌉", need: { water: 3, bridge: 1, lantern: 1 }, zone: "swamp", types: ["punctuation", "affixes"], hint: "A bridge over the bog, with a lantern." },
  { id: "willow",     name: "Willow Hollow",   icon: "🌿", need: { tree: 2, water: 3, mud: 3 }, zone: "swamp", types: ["wordclass", "grammar"],     hint: "Willow trees beside muddy water." },
  // Frostfall Peaks
  { id: "crystalcave",name: "Crystal Cave",    icon: "💎", need: { crystal: 3, snow: 4 }, zone: "peaks",      types: ["maths"],                     hint: "Crystals in the snow." },
  { id: "summit",     name: "Windy Summit",    icon: "🏔️", need: { height: 5, flowers: 1 }, zone: "peaks",    types: ["maths", "grammar"],          hint: "A flower right up high." },
  { id: "icerink",    name: "Ice Rink",        icon: "⛸️", need: { ice: 4, bench: 1 }, zone: "peaks",         types: ["maths", "vocab"],            hint: "Ice to skate on, and somewhere to sit." },
  // Ember Crater
  { id: "emberforge", name: "Ember Forge",     icon: "🔥", need: { lava: 2, path: 3, boulder: 1 }, zone: "crater", types: ["affixes", "punctuation"], hint: "A path by the lava, with a rock to work on." },
  { id: "hotspring",  name: "Hot Spring",      icon: "♨️", need: { water: 3, basalt: 4 }, zone: "crater",     types: ["homophones", "maths"],       hint: "Water among the black rock." },
  { id: "obsidian",   name: "Obsidian Garden", icon: "🖤", need: { crystal: 2, basalt: 5 }, zone: "crater",   types: ["maths", "grammar"],          hint: "Crystals on volcanic rock." },
  // Mirage Dunes
  { id: "oasis",      name: "Oasis",           icon: "🏝️", need: { water: 4, tree: 2 }, zone: "dunes",        types: ["homophones", "vocab"],       hint: "Water and trees in the desert." },
  { id: "ruins",      name: "Old Ruins",       icon: "🏛️", need: { boulder: 2, sign: 1, dune: 4 }, zone: "dunes", types: ["affixes", "grammar"],      hint: "Stones and a sign half-buried in the dunes." },
  { id: "cactus",     name: "Cactus Garden",   icon: "🌵", need: { tree: 3, flowers: 1, dune: 3 }, zone: "dunes", types: ["wordclass", "spelling"],   hint: "Cactus and a desert flower." },
  // Skyreach Isles
  { id: "cloudgarden",name: "Cloud Garden",    icon: "🌸", need: { flowers: 3, cloud: 5 }, zone: "sky",       types: ["spelling", "vocab"],         hint: "Flowers growing on the clouds." },
  { id: "windchimes", name: "Wind Chimes",     icon: "🎐", need: { lantern: 2, windmill: 1 }, zone: "sky",    types: ["grammar", "affixes"],        hint: "Lights and a windmill up in the breeze." },
  { id: "starwell",   name: "Star Well",       icon: "⭐", need: { crystal: 2, bridge: 1 }, zone: "sky",      types: ["maths", "punctuation"],      hint: "Crystals by a sky bridge." },
];
export const HAB_BY_ID = Object.fromEntries(HABITATS.map(h => [h.id, h]));
export const HAB_CAPACITY = 2;

// right answers needed and tries allowed, by rarity (the same as the main game)
export const HEARTS = { 1: [2, 3], 2: [2, 3], 3: [3, 4], 4: [3, 4], 5: [4, 6] };

export const SPARKS_PER_RIGHT = 3;
export const SPARKS_PER_PAGE = 5;
export const START_SPARKS = 8;
export const REQUEST_REWARD = 4;
export const EVOLVE_HEARTS = 3;   // requests a resident needs fulfilled before it evolves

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
  { item: "snowman", text: "Could you build me a Snow Pal? I’d love a friend to talk to." },
];

// Visiting a friend’s island
export const VISIT = { codeLength: 4, posEveryMs: 250, maxVisitors: 6, gift: 5, chestReward: 10, chestEveryMs: 5 * 60_000 };

// ---------- the fun stuff: fishing, rafts, daily surprises, dress-up ----------
// Word fishing: words to fish for when the question bank has no spelling word handy
export const FISH_WORDS = ["fish", "pond", "splash", "river", "frog", "shell", "wave", "boat", "rain", "cloud", "jump", "swim", "float", "drift", "reed", "stone", "ripple", "bubble", "otter", "beach"];
export const FISH_SPARKS = 2;            // sparks per letter-fish word
export const GOLD_FISH_SPARKS = 6;       // the golden fish, only at night
// River rafts: pop the bubbles that hold the right kind of word
export const WORD_CLASSES = {
  nouns: ["otter", "castle", "pencil", "garden", "rocket", "teacher", "island", "puppy", "lantern", "river", "dragon", "apple"],
  verbs: ["jump", "paddle", "giggle", "splash", "whisper", "climb", "dance", "swim", "shout", "float", "write", "zoom"],
  adjectives: ["fluffy", "brave", "sparkly", "gigantic", "tiny", "noisy", "gentle", "shiny", "soggy", "grumpy", "bright", "silly"],
};
export const RAFT_SPARKS = 1;            // per right bubble
// Creatures
export const SNACK_COST = 1;
export const SNIFF_RANGE = 10;           // how far a companion can smell a cache or a page
// Daily surprises: everyone in the class gets the same one, picked from the date
export const EVENTS = {
  meteor:   { icon: "🌠", name: "Meteor Shower", text: "Stars are falling tonight! Tap the fallen stars for sparks." },
  rainbow:  { icon: "🌈", name: "Rainbow Day", text: "The Spark Well gives double sparks today!" },
  merchant: { icon: "🎪", name: "Travelling Merchant", text: "A merchant has come to camp with rare plans to sell." },
  baby:     { icon: "🍼", name: "Lost Baby", text: "A baby creature is lost on the island. Find it and walk it home to camp!" },
};
export const STAR_SPARKS = 3;
export const BABY_SPARKS = 12;
// Dress-up: hats and bag colours, unlocked by doing things on the island
export const HATS = [
  { id: "cap", icon: "🧢", name: "Explorer Cap", need: null },
  { id: "flower", icon: "🌸", name: "Flower Crown", need: ["pages", 3, "Find 3 Lost Pages"] },
  { id: "beanie", icon: "🧶", name: "Cosy Beanie", need: ["fish", 3, "Catch 3 letter-fish words"] },
  { id: "pirate", icon: "🏴‍☠️", name: "Pirate Hat", need: ["rafts", 1, "Ride a raft to the sea"] },
  { id: "wizard", icon: "🧙", name: "Wizard Hat", need: ["guardians", 2, "Wake 2 guardians"] },
  { id: "crown", icon: "👑", name: "Golden Crown", need: ["caches", 5, "Find 5 spark caches"] },
];
export const BAGS = [
  { id: "orange", col: "#F2A93B", need: null }, { id: "teal", col: "#2EC4B6", need: null },
  { id: "pink", col: "#FF6FA8", need: ["fish", 1, "Catch a letter-fish word"] }, { id: "purple", col: "#8E5BD8", need: ["residents", 3, "Have 3 residents"] },
  { id: "gold", col: "#FFD23F", need: ["stars", 5, "Collect 5 fallen stars"] }, { id: "black", col: "#2B2140", need: ["guardians", 4, "Wake 4 guardians"] },
];

// ---------- adapting to each explorer ----------
// The help level comes from the last HELP_WINDOW answers (in Wildhaven, or the main game's until there are enough here).
// A teacher can also fix it in the journal's Island tab.
export const HELP = { window: 12, minAnswers: 5, extraBelow: 0.6, stretchFrom: 0.85, stretchMinAnswers: 8 };
