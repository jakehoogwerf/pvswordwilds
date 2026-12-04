// The story of Wildhaven: Keeper Wren's lines, the chapters, and the Lost Pages of
// the Great Lexicon. Each page is a short passage with a reading question, so the
// story itself is reading practice. Written for Year 3/4 readers.

export const KEEPER = "Keeper Wren";

export const PROLOGUE = [
  { h: "Welcome to Wildhaven, {name}!", p: "I’m Keeper Wren. I look after the Lighthouse Library on this little island. Wildhaven is where words are born. Every new word starts here as a tiny seed, grows up, and floats away across the sea into children’s stories." },
  { h: "Then the Hush came", p: "One night a grey quiet rolled over the island. The colours drained away. The Great Lexicon, the book that holds every word, lost its chapters. They flew off into the wind!" },
  { h: "The sleeping guardians", p: "Eight legendary guardians caught the chapters, one each. Then the Hush made them fall fast asleep. They’re still out there, holding the pages tight, waiting for someone to wake the island." },
  { h: "That someone is you", p: "Every right answer at the ✦ Spark Well gives you Word Sparks. Spend them on powers to wake the ground, build homes for creatures, and find the Lost Pages. Let’s start right here in Sunny Meadow." },
];

// One chapter per biome. goal lines are shown in the chapter card; tip is what Wren says when you ask.
export const CHAPTERS = [
  { title: "The Sleeping Librarian", guardian: "catalogue",
    start: "The meadow is where every word’s journey starts. Bloom the grey grass, grow flowers and make homes for creatures. Somewhere under the grey there are three Lost Pages… and a very tidy cat asleep on a stone.",
    tip: "Pages can hide under grey ground, and inside grey brambles. Bloom wakes both!",
    ready: "Do you hear that? Purring! Catalogue is stirring on her stone. Go to her shrine when you’re ready for her trial.",
    woke: "Catalogue is awake! With her Shelf Bridge you can cross water anywhere. The pages on Driftwood Beach sit on little islands… now you can reach them." },
  { title: "The Ink of the Deep", guardian: "inktopus",
    start: "Driftwood Beach! This is where the word bottles used to sail away. Little islands sit just off the shore, and I’m sure I saw paper on them.",
    tip: "The pages are on little islands. Use Catalogue’s Shelf Bridge (or Stonework on water) to cross.",
    ready: "The tide is turning purple… Inktopus is waking in the sea caves! Its shrine is on the beach.",
    woke: "Inktopus gave you Ink Tide! Whisperwood is full of black thorns that Bloom can’t touch. Ink Tide washes them away." },
  { title: "The Song in the Trees", guardian: "symphonix",
    start: "Whisperwood. Listen… nothing. This forest used to sing every morning. Black thorns grow where the music stopped. The pages are trapped inside them.",
    tip: "Black thorns only wash away with Inktopus’s Ink Tide.",
    ready: "A single note just floated through the trees. Symphonix is waking! Find its shrine in the forest.",
    woke: "Dawn Song is yours! Murkmire is hidden in fog so thick that nobody can see. A song of morning will lift it." },
  { title: "The Moon on the Water", guardian: "lunacorn",
    start: "Murkmire. Careful where you step! The fog here feeds on silence. The pages are lost somewhere inside the fog banks.",
    tip: "Fog lifts with Symphonix’s Dawn Song. Tap the fog itself.",
    ready: "Silver light on the water… Lunacorn is waking! Its shrine stands among the reeds.",
    woke: "Lunacorn taught you Starstep. Up in Frostfall Peaks the pages are on ledges too high to climb. Starstep builds steps up to them." },
  { title: "The Peak of Numbers", guardian: "pythagoryx",
    start: "Brrr, Frostfall Peaks! The maths creatures live up here. Pythagoryx hid its pages high on the ledges: ‘Every big climb is just lots of small steps.’",
    tip: "A ledge is too high when it’s 2 or more steps above you. Use Starstep (or Shape) on the tile beside it to make a step.",
    ready: "The snow is sparkling in perfect triangles! Pythagoryx is waking on the summit.",
    woke: "Triangle Bridge! Ember Crater is full of rivers of lava. A stone bridge will get you across." },
  { title: "The Inventor in the Fire", guardian: "gearagon",
    start: "Ember Crater, the island’s old workshop. When the colour comes back, the lava will glow again, so take care! The pages are on rocks in the middle of the lava.",
    tip: "Use Triangle Bridge to cross lava. Splash cools lava into rock, too.",
    ready: "Clank… clank… whirr! Gearagon is waking up by the crater. Its shrine is on the rim.",
    woke: "Dig Engine! The Mirage Dunes have buried the pages under heaps of sand. Now you can dig them out." },
  { title: "The Lion of Noon", guardian: "solarion",
    start: "Mirage Dunes. Don’t trust everything you see out here. The sand has piled up over the old ruins, and the pages are buried underneath.",
    tip: "Sand mounds only shift with Gearagon’s Dig Engine. Look for pages that peek out once you dig.",
    ready: "It’s so bright! Solarion’s mane is glowing. The sun lion is waking by the ruins.",
    woke: "Sunburst! Look up: the Skyreach Isles. The wind stair to reach them has gone still. Use Sunburst on the wind stair to start it again." },
  { title: "The Keeper of Every Word", guardian: "thesaurex",
    start: "The Skyreach Isles! Thesaurex lives up here, above the clouds. Storm clouds sit over the pages. Only sunshine will clear them.",
    tip: "Storm clouds clear with Solarion’s Sunburst. Wordfall works too, once you have it.",
    ready: "The clouds are turning into pages… Thesaurex is waking! Its shrine is on the biggest isle.",
    woke: "Thesaurex knew the truth all along. The Hush is Everwyrm’s sadness. The Heart Grove is open now. Let’s wake the island’s heart." },
  { title: "The Colour of Everything", guardian: "everwyrm",
    start: "The Heart Grove. Everwyrm is curled around the Great Lexicon, so grey you could mistake it for stone. Wake the grove around it, and show it the island is full of words again.",
    tip: "Wake most of the Heart Grove. Wordfall and Sunburst are perfect here.",
    ready: "All eight guardians are here, waiting. Everwyrm’s tail just twitched. This is it.",
    woke: "You did it. The whole island remembers its words. Wildhaven is yours to keep growing, forever." },
];

// The Lost Pages: 3 per biome (not the Heart Grove). q: [question, right answer, wrong, wrong]
export const PAGES = [
  // Sunny Meadow
  [
    { t: "Before the Words", text: "Long, long ago, Wildhaven was a quiet island. The waves made sounds and the wind made sounds, but nobody had any words. If a creature found a sweet berry, it could only point and smile. One morning, a dragon with scales of every colour flew down from the clouds. It dipped its tail in the sea and painted a shape on a flat rock. The shape said: hello. Every creature read it, and for the first time, they all said it out loud.",
      q: ["What did the dragon paint on the rock?", "The word hello", "A picture of a berry", "A map of the island"] },
    { t: "The First Library", text: "The creatures loved words so much that they wanted to keep them safe. A fluffy cat called Catalogue offered to help. She was very, very tidy. She sorted every word from A to Z and kept them all in a giant book called the Great Lexicon. When a creature forgot a word, Catalogue would purr, flick through the pages and find it in a second. “Ant, apple, arrow,” she would hum. “Everything has its place.”",
      q: ["Why was Catalogue good at looking after words?", "She was tidy and sorted them from A to Z", "She could fly very fast", "She was the biggest creature"] },
    { t: "Catalogue’s Promise", text: "When the Hush came, Catalogue was the first to notice. The flowers in the meadow went grey, and the bees forgot how to buzz. A page tore loose from the Lexicon and fluttered away. Catalogue leapt and caught it in her paws. “I promise I’ll keep this safe,” she whispered, “until someone brings the colour back.” Then she curled up on a warm stone and fell fast asleep.",
      q: ["What did Catalogue do when the page tore loose?", "She caught it and promised to keep it safe", "She chased the Hush away", "She hid it under the sea"] },
  ],
  // Driftwood Beach
  [
    { t: "Messages in Bottles", text: "Words did not stay on Wildhaven. When a word was ready, the creatures rolled it up, popped it in a glass bottle and threw it into the sea. The waves carried the bottles to faraway places, where children found them and used the words in their stories. Inktopus, who lived in the deep blue water, made the ink. With eight quills, it could write eight words at once.",
      q: ["How did words travel away from Wildhaven?", "In glass bottles carried by the waves", "On the backs of birds", "Through a long tunnel"] },
    { t: "Unread", text: "One year, fewer children wrote back. Bottles washed up on the beach still full, their words unread. Inktopus counted them sadly. “Seven… eight… nine. Nobody is reading them,” it sighed, and its ink turned pale grey. The other creatures noticed something strange, too. The rainbow dragon had not been seen for a whole season.",
      q: ["Why did Inktopus feel sad?", "The bottles came back with their words unread", "It lost one of its quills", "The sea was too cold"] },
    { t: "The Inky Clue", text: "Before it fell asleep, Inktopus wrote one last line on the inside of a shell: ‘The grey began in the middle of the island, not out at sea.’ It tucked the shell into the sand where only a careful explorer would look. Then it wrapped its eight arms around its page of the Lexicon and sank into a sleepy, inky dream.",
      q: ["Where did Inktopus think the grey began?", "In the middle of the island", "Out at sea", "On the beach"] },
  ],
  // Whisperwood
  [
    { t: "The Morning Chorus", text: "Every morning in Whisperwood, a bird of fire and music woke the forest. Symphonix sang words in perfect rhythm: “Sun-shine. But-ter-fly. Ad-ven-ture.” Each word was split into beats called syllables, and the trees clapped along with their leaves. Young creatures learnt to spell long words by singing them, one beat at a time.",
      q: ["How did young creatures learn to spell long words?", "By singing them one beat at a time", "By writing them in the sand", "By reading them backwards"] },
    { t: "The Thorns", text: "When the Hush crept into the forest, the songs became quieter and quieter. Where the music stopped, black thorns grew. They twisted around the paths and the clearings until nobody could get through. “Thorns grow where words go silent,” said Symphonix. “We must keep singing!” But the bird’s voice was getting tired.",
      q: ["What grew where the music stopped?", "Black thorns", "Bright flowers", "Tall mushrooms"] },
    { t: "A Song for Later", text: "Symphonix sang one last song and hid it inside its page of the Lexicon. It was a lullaby for a dragon. ‘Sleep, old friend, but not forever,’ it went. ‘When the words come back, we’ll wake together.’ Then the forest fell silent, and the fire-bird folded its wings like a sleeping ember.",
      q: ["Who was the lullaby for?", "A dragon", "A baby bird", "The trees"] },
  ],
  // Murkmire
  [
    { t: "Moonlight Reading", text: "In Murkmire it was always a little bit dark, and that was how the creatures liked it. Every night, a unicorn with a crescent-moon horn walked across the lily pads. Wherever Lunacorn stepped, the water glowed silver, bright enough to read by. Frogs, newts and swamp beetles gathered on the logs to share bedtime stories.",
      q: ["Why did the creatures gather when Lunacorn walked by?", "Its glow was bright enough to read by", "It brought them food", "It was time to go home"] },
    { t: "The Fog", text: "The Hush did not arrive in Murkmire as grey. It arrived as fog: thick, cold and quiet. It swallowed the moonlight. In the fog, the creatures could not see the words in their books, so they stopped reading. The less they read, the thicker the fog became. “It feeds on silence,” Lunacorn realised.",
      q: ["What made the fog grow thicker?", "The creatures stopping reading", "The moon getting brighter", "Too much rain"] },
    { t: "The Map in the Stars", text: "Lunacorn looked up through a gap in the fog and saw the stars. They made the shape of a dragon, curled up asleep in the middle of the island. “So that’s where you are,” it whispered. “You’re not gone. You’re just very, very tired.” Then the fog closed in again, and the unicorn lay down among the reeds.",
      q: ["What did the stars show?", "A dragon asleep in the middle of the island", "A map of the swamp", "A unicorn flying away"] },
  ],
  // Frostfall Peaks
  [
    { t: "Counting Snowflakes", text: "High in Frostfall Peaks lived the creatures who loved numbers. They counted snowflakes, measured icicles and built perfect triangles out of snow. Their leader was Pythagoryx, an oryx with horns shaped like right-angled triangles. “Words tell stories,” it liked to say, “and numbers tell us how big the story is.”",
      q: ["What shape were Pythagoryx’s horns?", "Right-angled triangles", "Circles", "Squares"] },
    { t: "The Missing Numbers", text: "When the Hush reached the mountains, the numbers began to vanish. A sign that once said ‘Summit: 1000 steps’ now just said ‘Summit: steps’. Creatures got lost, because they could not tell how far they had to go. Pythagoryx climbed to the very top and worked it out: the Hush was spreading from the middle of the island, a little further every night.",
      q: ["Why did creatures get lost?", "The numbers vanished, so they didn’t know how far to go", "Snow covered all the paths", "The mountain fell down"] },
    { t: "Ledges and Steps", text: "Pythagoryx knew that one day an explorer would come to help. So it hid its page high on a ledge. “Whoever reaches this,” it said, “will have to think, not just walk.” It scratched a note into the ice: ‘Every big climb is just lots of small steps.’ Then it lay down in the snow and slept.",
      q: ["What did the note in the ice say?", "Every big climb is just lots of small steps", "Never climb mountains", "The page is in the sea"] },
  ],
  // Ember Crater
  [
    { t: "The Island’s Workshop", text: "Ember Crater was the warmest place on Wildhaven. Inside it, a dragon made of gears, paintbrushes and test tubes ran the island’s workshop. Gearagon invented a new word whenever something new was made. When it built a machine that flipped pancakes, it called it a ‘pancakapult’. Not every new word caught on, but Gearagon never stopped trying.",
      q: ["What did Gearagon do when something new was made?", "It invented a new word for it", "It hid it in the lava", "It gave it to Catalogue"] },
    { t: "Cold Lava", text: "When the Hush came, the volcano cooled. The glowing lava turned to grey stone, and the workshop’s machines stopped turning. Gearagon tried everything: bellows, mirrors, even a giant spoon. Nothing worked. “A workshop needs fire,” it grumbled, “and a word needs someone to say it. Without them, everything just sits still.”",
      q: ["What happened to the lava when the Hush came?", "It cooled and turned to grey stone", "It flowed into the sea", "It became even hotter"] },
    { t: "The Blueprint", text: "In its very last moments awake, Gearagon drew a blueprint: a plan for a machine called the Wakening Engine. It would need the light of the sun, the song of the forest, the ink of the sea and the order of a library, all working together. Gearagon rolled the plan up inside its page and fell asleep with a gentle clank.",
      q: ["What is a blueprint?", "A plan for how to build something", "A blue painting of the sea", "A type of lava"] },
  ],
  // Mirage Dunes
  [
    { t: "The Lion of Noon", text: "In Mirage Dunes the sun shone brightest at midday, and that was when Solarion came out. The great sun lion’s mane blazed like a campfire. It guarded the old ruins, where the very first words ever written were carved into stone. Travellers sat in the shade of the ruins while Solarion told them what the carvings meant.",
      q: ["What was carved into the ruins?", "The first words ever written", "Pictures of lions", "A map to the sea"] },
    { t: "Mirages", text: "A mirage is something you think you can see, but it isn’t really there. When the Hush came, the desert filled with mirages. Creatures saw words shimmering in the air, but when they reached out to catch them, the words melted away. Sand piled up over the ruins until only the tops of the stones could be seen.",
      q: ["What is a mirage?", "Something you think you see, but isn’t really there", "A very tall sand dune", "A kind of desert flower"] },
    { t: "The Sun Will Rise", text: "Solarion was the last guardian on the ground to fall asleep, because the sun is always the last to give up. It roared one final time, so loudly that the wind carried the sound all the way up to the floating islands. “Thesaurex!” it called. “Keep the last page safe!” Then the lion closed its golden eyes.",
      q: ["Who did Solarion call to?", "Thesaurex, up on the floating islands", "Catalogue, in the meadow", "The travellers in the ruins"] },
  ],
  // Skyreach Isles
  [
    { t: "Words Above the Clouds", text: "Thesaurex lived on islands that floated above the clouds. Its wings were the pages of a giant book, and it knew every word ever made, along with all their friends. Ask it for ‘big’ and it would boom, “Large! Huge! Enormous! Gigantic!” Words that mean the same as each other are called synonyms, and Thesaurex collected them all.",
      q: ["What are synonyms?", "Words that mean the same as each other", "Words that rhyme", "Words spelled backwards"] },
    { t: "The Truth About the Hush", text: "From high in the sky, Thesaurex could see the whole island, and at last it understood. The Hush wasn’t a monster. It was what happened when words stopped being shared. Everwyrm, the rainbow dragon who painted the very first word, had grown sad when nobody read any more. Its colours faded, and as it slept, its sadness spread across the island like grey paint.",
      q: ["What was the Hush, really?", "What happened when words stopped being shared", "A grey monster from the sea", "A storm cloud"] },
    { t: "How to Wake a Dragon", text: "Thesaurex wrote the answer on its very last page. ‘You cannot wake Everwyrm with noise. You cannot wake it with force. You wake it by showing it that words are loved again: an island full of colour, creatures who read, and friends who share stories.’ Then it folded its wings around the page and drifted to sleep on a cloud.",
      q: ["How can Everwyrm be woken?", "By showing it that words are loved again", "By making a very loud noise", "By pushing it very hard"] },
  ],
];

// What each guardian says at the start and end of its trial.
export const TRIAL_LINES = {
  catalogue:  ["“Mrrrow… who’s tidying my meadow? Show me you know your words, little one.”", "“Purrfect. Everything in its place. Take my Shelf Bridge, and take this page back to the Lexicon.”"],
  inktopus:   ["“Blub… eight quills, eight questions… are you ready to write with me?”", "“My ink is blue again! Take Ink Tide. Wash the thorns from Whisperwood.”"],
  symphonix:  ["“A song needs every beat in the right place. Sing with me!”", "“The forest is singing again! Dawn Song is yours. Lift the fog for Lunacorn.”"],
  lunacorn:   ["“Hush now… read carefully, and the moon will show you the way.”", "“The water glows silver again. Take Starstep, and climb to the peaks.”"],
  pythagoryx: ["“Numbers never lie. Let’s see how carefully you think.”", "“Correct, every step. Take Triangle Bridge. The crater is waiting.”"],
  gearagon:   ["“Clank! A test! An experiment! A quiz-a-tron! Ready?”", "“Whirr-ding! The workshop’s fire is back! Take my Dig Engine!”"],
  solarion:   ["“The sun sees everything. Show me what you have learnt, explorer.”", "“ROAR! The noon has returned! Take Sunburst, and wake the wind to the sky.”"],
  thesaurex:  ["“Large! Huge! Enormous! That’s how big this test is. Let’s begin.”", "“Magnificent! Splendid! Marvellous! Take Wordfall… and go to the heart.”"],
  everwyrm:   ["The grey dragon opens one eye. It doesn’t speak. It just waits to see if words are loved again.", "“…hello.” Everwyrm’s first word in a hundred years. Colour pours out of it like a waterfall."],
};

export const ENDING = [
  { h: "The island remembers", p: "Everwyrm stretched its wings, and every colour that had ever faded came flooding back at once. The Great Lexicon flapped open, and all nine chapters flew home." },
  { h: "Words, shared", p: "“I thought nobody needed words any more,” said Everwyrm. “But you answered every question. You read every page. You made homes for every creature who came.”" },
  { h: "Keep going", p: "Wildhaven is yours now, {name}. Keep building, keep reading, and keep sharing stories, because that’s what keeps the colour here. Your friends can visit any time." },
];

// Hints shown when you tap a Lost Page you can’t reach yet.
export const PAGE_HINTS = [
  "This page is under grey brambles. Bloom wakes them up.",
  "The page is on a little island. You need a bridge!",
  "Black thorns are in the way. Inktopus’s Ink Tide washes them away.",
  "Fog is hiding the page. Symphonix’s Dawn Song lifts fog.",
  "The ledge is too high to climb. Make a step beside it with Starstep or Shape.",
  "There’s lava in the way. Triangle Bridge crosses lava, and Splash cools it.",
  "The page is buried in sand mounds. Gearagon’s Dig Engine can dig it out.",
  "Storm clouds are in the way. Solarion’s Sunburst clears them.",
];

// Keeper Wren, drawn for the dialogue cards.
export const WREN_SVG = `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <circle cx="60" cy="60" r="58" fill="#FFE8B8"/>
  <path d="M20 120c2-26 18-40 40-40s38 14 40 40z" fill="#FFC12E"/><path d="M52 82h16l-8 22z" fill="#F7EFE3"/>
  <path d="M38 92c6 6 8 18 8 28M82 92c-6 6-8 18-8 28" stroke="#E09B00" stroke-width="3" fill="none"/>
  <circle cx="60" cy="56" r="26" fill="#F6D2B5"/>
  <path d="M33 54c0-20 12-30 27-30s27 10 27 30c-6-10-16-14-27-14S39 44 33 54z" fill="#C9C1D6"/>
  <circle cx="60" cy="22" r="11" fill="#C9C1D6"/><path d="M54 20c4-4 8-4 12 0" stroke="#A79DB8" stroke-width="2" fill="none"/>
  <circle cx="49" cy="58" r="8" fill="#fff" stroke="#3B2A5A" stroke-width="2.4"/><circle cx="71" cy="58" r="8" fill="#fff" stroke="#3B2A5A" stroke-width="2.4"/>
  <path d="M57 58h6" stroke="#3B2A5A" stroke-width="2.4"/><circle cx="49" cy="59" r="2.8" fill="#2B2140"/><circle cx="71" cy="59" r="2.8" fill="#2B2140"/>
  <circle cx="42" cy="68" r="4" fill="#FF9DB0" opacity=".7"/><circle cx="78" cy="68" r="4" fill="#FF9DB0" opacity=".7"/>
  <path d="M53 71c4 4 10 4 14 0" stroke="#7A3E2A" stroke-width="2.6" fill="none" stroke-linecap="round"/>
</svg>`;
